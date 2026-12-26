// Asks EPS what happened to a payment, then records the answer. The return
// address EPS sends people to proves nothing, so only this check activates a plan.
import { checkPayment, type EpsCredentials } from '../_shared/eps.ts';
import { PublicError, serveSignedIn } from '../_shared/http.ts';

serveSignedIn(async (_req, body, { asUser, asService }) => {
  // Row level security shows people their own payments, and admins all of them.
  const { data: payment, error } = await asUser
    .from('payments').select('*').eq('id', String(body.payment_id ?? '')).maybeSingle();
  if (error || !payment || payment.provider !== 'eps') throw new PublicError('payment_not_found', 404);
  if (payment.status === 'paid' || payment.status === 'review') return payment;

  const { data, error: credsError } = await asService.rpc('eps_credentials');
  if (credsError) throw credsError;
  const creds = data as EpsCredentials;
  // A test payment must not be checked against the live gateway, or the reverse.
  if (creds.mode !== payment.mode || !creds.password || !creds.hash_key) {
    throw new PublicError('gateway_mode_changed', 409);
  }

  const result = await checkPayment(creds, payment.merchant_transaction_id);
  if (result.status === 'pending') return payment;

  const { data: settled, error: settleError } = await asService.rpc('settle_eps_payment', {
    p_payment_id: payment.id,
    p_status: result.status,
    p_amount: result.amount,
    p_gateway_id: result.gatewayId,
    p_method: result.method,
  });
  if (settleError) throw settleError;
  return settled;
});
