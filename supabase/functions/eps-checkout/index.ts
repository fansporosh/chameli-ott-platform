// Starts an EPS payment for a plan and returns the address of the payment page.
import { type EpsCredentials, initializePayment } from '../_shared/eps.ts';
import { PublicError, serveSignedIn } from '../_shared/http.ts';

const KNOWN_ERRORS = ['suspended', 'eps_unavailable', 'too_many_attempts', 'plan_not_for_sale'];

serveSignedIn(async (req, body, { user, asUser, asService }) => {
  const phone = String(body.phone ?? '').replace(/[\s-]/g, '').replace(/^\+?88(?=01)/, '');
  if (!/^01[3-9]\d{8}$/.test(phone)) throw new PublicError('bad_phone');

  // Browsers send Origin. SITE_URL covers callers without one, such as the phone app.
  const site = Deno.env.get('SITE_URL') || req.headers.get('Origin');
  if (!site) throw new PublicError('no_return_address');

  // The database picks the price, so the browser cannot change it.
  const { data: payment, error } = await asUser.rpc('start_eps_payment', {
    p_plan: body.plan,
    p_billing: body.billing,
  });
  if (error) {
    if (KNOWN_ERRORS.includes(error.message)) throw new PublicError(error.message);
    throw error;
  }

  const { data: creds, error: credsError } = await asService.rpc('eps_credentials');
  if (credsError) throw credsError;

  const { data: profile } = await asUser.from('profiles').select('full_name').eq('user_id', user.id).maybeSingle();

  const redirectUrl = await initializePayment(creds as EpsCredentials, {
    paymentId: payment.id,
    merchantTransactionId: payment.merchant_transaction_id,
    amount: Number(payment.amount),
    productName: `Chameli ${payment.plan_slug} (${payment.billing})`,
    returnUrl: `${site.replace(/\/$/, '')}/payment/${payment.id}`,
    customer: { name: profile?.full_name || 'Chameli user', email: user.email ?? '', phone },
    ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '',
  });
  return { payment_id: payment.id, redirect_url: redirectUrl };
});
