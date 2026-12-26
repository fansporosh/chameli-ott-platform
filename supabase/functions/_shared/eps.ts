// Client for the EPS (Easy Payment System, eps.com.bd) merchant API.
// Every request carries x-hash: Base64(HMAC-SHA512(hash key, input)), where the
// input is the username for GetToken and the merchant transaction id otherwise.

const BASE_URL = {
  sandbox: 'https://sandboxpgapi.eps.com.bd',
  live: 'https://pgapi.eps.com.bd',
};

export interface EpsCredentials {
  enabled: boolean;
  mode: 'sandbox' | 'live';
  merchant_id: string;
  store_id: string;
  username: string;
  password: string | null;
  hash_key: string | null;
}

export interface EpsOrder {
  paymentId: string;
  merchantTransactionId: string;
  amount: number;
  productName: string;
  returnUrl: string;
  customer: { name: string; email: string; phone: string };
  ipAddress: string;
}

export interface EpsStatus {
  status: 'paid' | 'failed' | 'cancelled' | 'pending';
  amount: number | null;
  gatewayId: string;
  method: string;
}

async function xHash(hashKey: string, input: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(hashKey), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(input));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

async function request(creds: EpsCredentials, path: string, hashInput: string, init: RequestInit) {
  // EPS_BASE_URL is for automated tests only.
  const base = Deno.env.get('EPS_BASE_URL') || BASE_URL[creds.mode];
  const response = await fetch(base + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-hash': await xHash(creds.hash_key!, hashInput),
      ...init.headers,
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`EPS ${path} answered HTTP ${response.status}`);
  return await response.json();
}

async function getToken(creds: EpsCredentials): Promise<string> {
  const data = await request(creds, '/v1/Auth/GetToken', creds.username, {
    method: 'POST',
    body: JSON.stringify({ userName: creds.username, password: creds.password }),
  });
  if (!data.token) throw new Error(`EPS login failed: ${data.errorMessage || 'no token'}`);
  return data.token;
}

/** Creates the EPS session and returns the address of its payment page. */
export async function initializePayment(creds: EpsCredentials, order: EpsOrder): Promise<string> {
  const token = await getToken(creds);
  const data = await request(creds, '/v1/EPSEngine/InitializeEPS', order.merchantTransactionId, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      merchantId: creds.merchant_id,
      storeId: creds.store_id,
      CustomerOrderId: order.paymentId,
      merchantTransactionId: order.merchantTransactionId,
      transactionTypeId: 1, // web
      financialEntityId: 0,
      transitionStatusId: 0,
      totalAmount: order.amount,
      ipAddress: order.ipAddress,
      version: '1',
      successUrl: order.returnUrl,
      failUrl: order.returnUrl,
      cancelUrl: order.returnUrl,
      customerName: order.customer.name,
      customerEmail: order.customer.email,
      customerPhone: order.customer.phone,
      // Nothing is shipped, so no address is collected.
      customerAddress: 'N/A',
      customerCity: 'N/A',
      customerState: 'N/A',
      customerPostcode: 'N/A',
      customerCountry: 'BD',
      shippingMethod: 'NO',
      noOfItem: '1',
      productName: order.productName,
      productProfile: 'general',
      productCategory: 'Subscription',
      ProductList: [{
        ProductName: order.productName,
        NoOfItem: '1',
        ProductProfile: 'general',
        ProductCategory: 'Subscription',
        ProductPrice: order.amount.toFixed(2),
      }],
    }),
  });
  if (!data.RedirectURL) throw new Error(`EPS refused the payment: ${data.ErrorMessage || 'no payment page'}`);
  return data.RedirectURL;
}

/** Asks EPS what happened to a payment. */
export async function checkPayment(creds: EpsCredentials, merchantTransactionId: string): Promise<EpsStatus> {
  const token = await getToken(creds);
  const data = await request(
    creds,
    `/v1/EPSEngine/CheckMerchantTransactionStatus?merchantTransactionId=${encodeURIComponent(merchantTransactionId)}`,
    merchantTransactionId,
    { method: 'GET', headers: { Authorization: `Bearer ${token}` } },
  );

  const word = String(data.Status ?? '').trim().toLowerCase();
  let status: EpsStatus['status'] = 'pending';
  if (word === 'success') status = 'paid';
  else if (word.startsWith('fail')) status = 'failed';
  else if (word.startsWith('cancel')) status = 'cancelled';

  // Never accept an answer about some other transaction.
  if (status !== 'pending' && data.MerchantTransactionId !== merchantTransactionId) {
    throw new Error('EPS answered about a different transaction');
  }

  const amount = Number.parseFloat(String(data.TotalAmount ?? '').replaceAll(',', ''));
  return {
    status,
    amount: Number.isFinite(amount) ? amount : null,
    gatewayId: String(data.EpsTransactionId ?? data.EPSTransactionId ?? ''),
    method: String(data.FinancialEntity ?? ''),
  };
}
