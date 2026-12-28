import crypto from 'node:crypto';
import {
  getEnv, readJsonFile, writeJsonFile, updateJsonFile, repoInfo,
  stripSecrets, signToken, verifyToken, passwordFor, useGithub,
} from './store.js';

const DEFAULT_CONFIG = {
  store: { name: 'Trendy tees', currency: 'USD', currencySymbol: '$' },
  design: {},
  contact: { channels: {}, checkoutChannels: [] },
  checkout: {},
  payments: { methods: { cod: true, social: true } },
  features: {},
  coupons: [],
  productOptions: [],
};

const ORDER_STATUSES = ['new', 'in_process', 'done', 'blocked'];
const PAYMENT_STATUSES = ['pending', 'cod', 'paid', 'refunded', 'failed'];

function ok(body, status = 200) {
  return { status, body };
}

function err(message, status = 400) {
  return { status, body: { error: message } };
}

function authHeader(headers) {
  if (!headers) return '';
  const h = headers.authorization || headers.Authorization || '';
  return String(h).startsWith('Bearer ') ? String(h).slice(7).trim() : '';
}

function requireAuth(headers, roles) {
  const token = authHeader(headers);
  const payload = verifyToken(token);
  if (!payload) return { error: err('Not signed in or session expired', 401) };
  if (roles && !roles.includes(payload.role)) return { error: err('Not allowed for this account', 403) };
  return { payload };
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a || '')).digest();
  const hb = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function cleanString(v, max = 500) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function normalizeCoupons(coupons) {
  if (Array.isArray(coupons)) {
    return coupons.filter(c => c && typeof c === 'object').map(c => ({ ...c, code: cleanString(c.code, 40).toUpperCase() }));
  }
  if (coupons && typeof coupons === 'object') {
    return Object.entries(coupons).map(([code, val]) => ({
      code: code.toUpperCase(),
      ...(val && typeof val === 'object' ? val : { percent: Number(val) || 0 }),
    }));
  }
  return [];
}

function calculateTotals(config, items, couponCode) {
  const subtotal = round2(items.reduce((sum, it) => sum + it.price * it.qty, 0));
  const coupons = normalizeCoupons(config.coupons);
  const code = cleanString(couponCode, 40).toUpperCase();
  const coupon = code ? coupons.find(c => c.code === code && c.active !== false) || null : null;
  let discount = 0;
  let couponApplied = null;
  let couponMessage = '';
  if (code) {
    if (!coupon) {
      couponMessage = 'Coupon code not found';
    } else {
      const exp = coupon.expiresAt ? Date.parse(coupon.expiresAt) : NaN;
      const min = Number(coupon.minSubtotal) || 0;
      if (Number.isFinite(exp) && exp < Date.now()) {
        couponMessage = 'This coupon has expired';
      } else if (min > 0 && subtotal < min) {
        const sym = cleanString(config.store?.currencySymbol || '$', 8);
        couponMessage = `Requires a minimum order of ${sym}${min}`;
      } else {
        if (coupon.percent != null && Number(coupon.percent) > 0) {
          discount = subtotal * Math.min(100, Number(coupon.percent)) / 100;
        } else if (coupon.amount != null && Number(coupon.amount) > 0) {
          discount = Number(coupon.amount);
        } else if (coupon.value != null && Number(coupon.value) > 0) {
          discount = Number(coupon.value);
        }
        discount = Math.min(subtotal, round2(discount));
        couponApplied = coupon.code;
      }
    }
  }
  const checkout = config.checkout || {};
  const shippingFee = Math.max(0, Number(checkout.shippingFee) || 0);
  const freeThreshold = Math.max(0, Number(checkout.freeShippingThreshold) || 0);
  const shipping = shippingFee > 0 && !(freeThreshold > 0 && subtotal >= freeThreshold) ? round2(shippingFee) : 0;
  const taxPercent = Math.max(0, Number(checkout.taxPercent) || 0);
  const tax = round2((subtotal - discount) * taxPercent / 100);
  const total = round2(Math.max(0, subtotal - discount + shipping + tax));
  return { subtotal, discount, couponApplied, couponMessage, shipping, tax, total, availableCoupons: coupons.length };
}

function normalizeProduct(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const price = Number(p.price);
  return {
    id: cleanString(p.id, 80),
    name: cleanString(p.name, 180),
    price: Number.isFinite(price) ? price : 0,
    ...p,
  };
}

function makeOrderId() {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `TT-${ymd}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

async function handleAuth(body) {
  const role = cleanString(body?.role, 20).toLowerCase();
  const password = String(body?.password || '');
  if (role !== 'admin' && role !== 'setup') return err('Invalid account type');
  const expected = passwordFor(role);
  if (!expected) {
    return err(`${role === 'admin' ? 'ADMIN_PASSWORD' : 'SETUP_PASSWORD'} is not configured in the environment`, 500);
  }
  if (!password || !safeEqual(password, expected)) return err('Wrong password', 401);
  return ok({ token: signToken(role), role, expiresIn: 43200 });
}

async function handleGetConfig() {
  const { data } = await readJsonFile('config.json', DEFAULT_CONFIG);
  // Merge a few guaranteed defaults without overwriting user settings.
  const config = { ...DEFAULT_CONFIG, ...(data && typeof data === 'object' ? data : {}) };
  return ok(stripSecrets(config));
}

async function handleSaveConfig(body, headers) {
  const auth = requireAuth(headers, ['admin', 'setup']);
  if (auth.error) return auth.error;
  const candidate = body?.config && typeof body.config === 'object' ? body.config : body;
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return err('Config must be a JSON object');
  const clean = stripSecrets(candidate);
  clean.updatedAt = new Date().toISOString();
  await writeJsonFile('config.json', clean, 'Update website config via setup');
  return ok({ saved: true, config: clean });
}

async function handleGetProducts() {
  const { data } = await readJsonFile('products.json', []);
  const list = Array.isArray(data) ? data.map(normalizeProduct).filter(p => p.id || p.name) : [];
  return ok(list);
}

async function handleSaveProducts(body, headers) {
  const auth = requireAuth(headers, ['admin']);
  if (auth.error) return auth.error;
  const raw = Array.isArray(body) ? body : body?.products;
  if (!Array.isArray(raw)) return err('Products must be an array');
  if (raw.length > 2000) return err('Too many products', 413);
  const seen = new Set();
  const products = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = normalizeProduct(raw[i]);
    if (!item.id) item.id = `p_${Date.now()}_${i}`;
    if (!item.name) return err(`Product ${i + 1} needs a name`);
    if (seen.has(item.id)) item.id = `${item.id}_${i}`;
    seen.add(item.id);
    products.push(item);
  }
  await writeJsonFile('products.json', products, 'Update products.json via admin');
  return ok({ saved: true, count: products.length, products });
}

async function handleGetOrders(headers) {
  const auth = requireAuth(headers, ['admin']);
  if (auth.error) return auth.error;
  const { data } = await readJsonFile('orders.json', []);
  return ok(Array.isArray(data) ? data : []);
}

async function handleCreateOrder(body) {
  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (!rawItems.length) return err('Your bag is empty');
  if (rawItems.length > 100) return err('Too many items in one order', 413);

  const [{ data: cfg }, { data: productList }] = await Promise.all([
    readJsonFile('config.json', DEFAULT_CONFIG),
    readJsonFile('products.json', []),
  ]);
  const config = { ...DEFAULT_CONFIG, ...(cfg && typeof cfg === 'object' ? cfg : {}) };
  const products = Array.isArray(productList) ? productList.map(normalizeProduct) : [];
  const byId = new Map(products.map(p => [String(p.id), p]));

  const items = [];
  for (const raw of rawItems) {
    const id = cleanString(raw?.id, 80);
    const qty = Math.max(1, Math.min(99, Math.floor(Number(raw?.qty) || 1)));
    const product = byId.get(id);
    if (!product) return err('A product in your bag is no longer available', 409);
    if (product.stock === 'out_of_stock') return err(`${product.name} is out of stock`, 409);
    items.push({
      id: String(product.id),
      name: product.name,
      price: round2(product.price),
      qty,
      spec: cleanString(raw?.spec, 240),
      image: cleanString(raw?.image, 800),
    });
  }

  const totals = calculateTotals(config, items, body?.couponCode);
  const couponInput = cleanString(body?.couponCode, 40).toUpperCase();
  const currency = cleanString(config.store?.currency || 'USD', 10).toUpperCase();
  const currencySymbol = cleanString(config.store?.currencySymbol || '$', 8);
  const isQuote = body?.quote === true || body?.action === 'quote';

  if (isQuote) {
    return ok({
      quote: true,
      items: items.map(it => ({ ...it, lineTotal: round2(it.price * it.qty) })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode: totals.couponApplied || '',
      couponMessage: totals.couponMessage || '',
      couponRejected: couponInput && !totals.couponApplied ? couponInput : '',
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      currency,
      currencySymbol,
    });
  }

  const customerRaw = body?.customer && typeof body.customer === 'object' ? body.customer : {};
  const customer = {
    name: cleanString(customerRaw.name, 160),
    phone: cleanString(customerRaw.phone, 60),
    email: cleanString(customerRaw.email, 200),
    address1: cleanString(customerRaw.address1, 240),
    address2: cleanString(customerRaw.address2, 240),
    city: cleanString(customerRaw.city, 120),
    state: cleanString(customerRaw.state, 120),
    zip: cleanString(customerRaw.zip, 40),
    country: cleanString(customerRaw.country, 120),
    notes: cleanString(customerRaw.notes, 1200),
  };

  const checkout = config.checkout || {};
  const missing = [];
  if (!customer.name) missing.push('Full name is required');
  if (checkout.requirePhone !== false && !customer.phone) missing.push('Phone number is required');
  if (checkout.requireEmail && !customer.email) missing.push('Email is required');
  if (!customer.address1) missing.push('Address is required');
  if (!customer.city) missing.push('City is required');
  if (!customer.country) missing.push('Country is required');
  if (missing.length) return err(missing[0], 400);

  const method = cleanString(body?.paymentMethod, 30).toLowerCase() || 'cod';
  const methods = (config.payments && config.payments.methods) || { cod: true };
  if (!['cod', 'social', 'stripe', 'paypal', 'razorpay'].includes(method)) return err('Invalid payment method');
  if (methods[method] === false) return err('That payment method is not enabled');

  const order = {
    id: makeOrderId(),
    createdAt: new Date().toISOString(),
    status: 'new',
    paymentMethod: method,
    paymentStatus: method === 'cod' ? 'cod' : 'pending',
    customer,
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: totals.couponApplied || '',
    shipping: totals.shipping,
    tax: totals.tax,
    total: totals.total,
    currency,
    currencySymbol,
    storeName: cleanString(config.store?.name || 'Trendy tees', 160),
    source: cleanString(body?.source || 'storefront', 40),
    couponRejected: couponInput && !totals.couponApplied ? couponInput : '',
  };

  await updateJsonFile('orders.json', (orders) => {
    const list = Array.isArray(orders) ? orders : [];
    list.unshift(order);
    return list;
  }, `New order ${order.id} via checkout`, []);
  return ok(order, 201);
}

async function handleUpdateOrder(body, headers) {
  const auth = requireAuth(headers, ['admin']);
  if (auth.error) return auth.error;
  const id = cleanString(body?.id, 100);
  if (!id) return err('Order id is required');
  let updated = null;
  await updateJsonFile('orders.json', (orders) => {
    const list = Array.isArray(orders) ? orders : [];
    const idx = list.findIndex(o => String(o.id) === id);
    if (idx === -1) throw Object.assign(new Error('Order not found'), { status: 404 });
    const next = { ...list[idx] };
    if (body.status != null) {
      if (!ORDER_STATUSES.includes(body.status)) throw Object.assign(new Error('Invalid status'), { status: 400 });
      next.status = body.status;
    }
    if (body.paymentStatus != null) {
      if (!PAYMENT_STATUSES.includes(body.paymentStatus)) throw Object.assign(new Error('Invalid payment status'), { status: 400 });
      next.paymentStatus = body.paymentStatus;
    }
    if (body.adminNote != null) next.adminNote = cleanString(body.adminNote, 2000);
    next.updatedAt = new Date().toISOString();
    list[idx] = next;
    updated = next;
    return list;
  }, `Update order ${id}`, []);
  return ok({ saved: true, order: updated });
}

async function handleDeleteOrder(body, headers) {
  const auth = requireAuth(headers, ['admin']);
  if (auth.error) return auth.error;
  const id = cleanString(body?.id, 100);
  if (!id) return err('Order id is required');
  let removed = false;
  await updateJsonFile('orders.json', (orders) => {
    const list = Array.isArray(orders) ? orders : [];
    const next = list.filter(o => String(o.id) !== id);
    removed = next.length !== list.length;
    return next;
  }, `Delete order ${id}`, []);
  if (!removed) return err('Order not found', 404);
  return ok({ deleted: true });
}

async function handleUpload(body, headers) {
  const auth = requireAuth(headers, ['admin', 'setup']);
  if (auth.error) return auth.error;
  const env = getEnv();
  if (!env.imgbbKey) return err('IMGBB_API_KEY is not configured in the environment', 500);
  let image = body?.image;
  let name = cleanString(body?.name || 'upload', 100).replace(/[^\w.\-]+/g, '_');
  if (body?.url) {
    image = cleanString(body.url, 2000);
    if (!/^https?:\/\//i.test(image)) return err('Image URL must start with http:// or https://');
  }
  if (!image || typeof image !== 'string') return err('No image provided');
  if (!body?.url && image.startsWith('data:')) image = image.split(',')[1] || '';
  if (!image) return err('No image data provided');
  if (image.length > 9 * 1024 * 1024) return err('Image is too large (max ~6 MB after compression)', 413);

  const params = new URLSearchParams();
  params.append('image', image);
  if (name) params.append('name', name.slice(0, 64));
  const r = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.imgbbKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  let data;
  try { data = await r.json(); } catch { data = null; }
  if (!r.ok || !data?.success) {
    return err(data?.error?.message || 'ImgBB upload failed', 502);
  }
  return ok({
    url: data.data.url,
    displayUrl: data.data.display_url || data.data.url,
    deleteUrl: data.data.delete_url || '',
    thumb: data.data.thumb?.url || '',
    width: data.data.width,
    height: data.data.height,
  });
}

async function handleStatus(headers) {
  const auth = requireAuth(headers, ['admin', 'setup']);
  if (auth.error) return auth.error;
  const env = getEnv();
  const repo = await repoInfo();
  return ok({
    mode: useGithub() ? 'github' : (env.isVercel ? 'unconfigured' : 'local'),
    vercel: env.isVercel,
    configured: {
      githubToken: !!env.githubToken,
      githubRepo: !!env.githubRepo,
      imgbb: !!env.imgbbKey,
      adminPassword: !!passwordFor('admin'),
      setupPassword: !!passwordFor('setup'),
      stripe: !!env.stripeSecret,
    },
    repo,
    role: auth.payload?.role || '',
  });
}

function stripeFormBody(body) {
  if (!body || typeof body !== 'object') return null;
  return body;
}

async function handleCreateCheckoutSession(body) {
  const env = getEnv();
  if (!env.stripeSecret) return err('STRIPE_SECRET_KEY is not set. Add it in Vercel environment variables.', 500);
  const orderId = cleanString(body?.orderId, 100);
  if (!orderId) return err('Missing order id');
  const { data: orderList } = await readJsonFile('orders.json', []);
  const order = Array.isArray(orderList) ? orderList.find(o => String(o.id) === orderId) : null;
  if (!order) return err('Order not found', 404);
  if (order.paymentMethod !== 'stripe') return err('This order is not set up for card payment');
  if (order.paymentStatus === 'paid') return err('This order is already paid', 409);
  const amount = Math.round(Number(order.total) * 100);
  if (!Number.isFinite(amount) || amount <= 0) return err('This order does not have a valid total');
  const currency = cleanString(order.currency || 'USD', 10).toLowerCase();
  const successUrl = cleanString(body?.successUrl, 1000);
  if (!successUrl) return err('Missing payment return URL');
  const cancelUrl = cleanString(body?.cancelUrl, 1000) || successUrl;
  const params = new URLSearchParams();
  params.append('mode', 'payment');
  params.append('success_url', successUrl);
  params.append('cancel_url', cancelUrl);
  const email = cleanString(body?.customerEmail || order.customer?.email, 200);
  if (email) params.append('customer_email', email);
  params.append('metadata[order_id]', String(order.id));
  params.append('client_reference_id', String(order.id));
  params.append('line_items[0][price_data][currency]', currency);
  params.append('line_items[0][price_data][product_data][name]', cleanString(`Order ${order.id}`, 250));
  const summary = (Array.isArray(order.items) ? order.items : [])
    .map(it => `${cleanString(it.name, 120)} × ${Math.max(1, Number(it.qty) || 1)}`)
    .join(', ');
  if (summary) params.append('line_items[0][price_data][product_data][description]', summary.slice(0, 500));
  params.append('line_items[0][price_data][unit_amount]', String(amount));
  params.append('line_items[0][quantity]', '1');
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.stripeSecret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  let data = null;
  try { data = await r.json(); } catch {}
  if (!r.ok) return err(data?.error?.message || 'Stripe declined the request', 400);
  return ok({ url: data.url, id: data.id });
}

async function handleVerifyPayment(body) {
  const env = getEnv();
  if (!env.stripeSecret) return err('Stripe is not configured', 500);
  const sessionId = cleanString(body?.sessionId, 200);
  const orderId = cleanString(body?.orderId, 100);
  if (!sessionId || !orderId) return err('Missing Stripe session or order id');
  const { data: orderList } = await readJsonFile('orders.json', []);
  const order = Array.isArray(orderList) ? orderList.find(o => String(o.id) === orderId) : null;
  if (!order) return err('Order not found', 404);
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${env.stripeSecret}` },
  });
  let data = null;
  try { data = await r.json(); } catch {}
  if (!r.ok) return err(data?.error?.message || 'Could not verify payment', 400);
  if (cleanString(data?.metadata?.order_id, 100) !== orderId) {
    return err('Payment session does not match this order', 400);
  }
  const expectedAmount = Math.round(Number(order.total) * 100);
  const expectedCurrency = cleanString(order.currency || 'USD', 10).toLowerCase();
  if (Number(data?.amount_total) !== expectedAmount || cleanString(data?.currency, 10).toLowerCase() !== expectedCurrency) {
    return err('Payment amount does not match this order', 400);
  }
  const paid = data.payment_status === 'paid';
  if (paid && order.paymentStatus !== 'paid') {
    await updateJsonFile('orders.json', (orders) => {
      const list = Array.isArray(orders) ? orders : [];
      const idx = list.findIndex(o => String(o.id) === orderId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], paymentStatus: 'paid', paidAt: new Date().toISOString(), stripeSessionId: sessionId };
      }
      return list;
    }, `Mark order ${orderId} paid`, []);
  }
  return ok({ paid, paymentStatus: paid ? 'paid' : (data.payment_status || 'unknown'), orderId });
}

export async function handleApi(pathname, method, headers, body) {
  const route = pathname.replace(/\/+$/, '') || '/';
  const m = String(method || 'GET').toUpperCase();
  try {
    if (route === '/api/auth' && m === 'POST') return await handleAuth(body);
    if (route === '/api/config' && m === 'GET') return await handleGetConfig();
    if (route === '/api/config' && (m === 'PUT' || m === 'POST')) return await handleSaveConfig(body, headers);
    if (route === '/api/products' && m === 'GET') return await handleGetProducts();
    if (route === '/api/products' && (m === 'PUT' || m === 'POST')) return await handleSaveProducts(body, headers);
    if (route === '/api/orders' && m === 'GET') return await handleGetOrders(headers);
    if (route === '/api/orders' && m === 'POST') return await handleCreateOrder(body);
    if (route === '/api/orders' && (m === 'PUT' || m === 'PATCH')) return await handleUpdateOrder(body, headers);
    if (route === '/api/orders' && m === 'DELETE') return await handleDeleteOrder(body, headers);
    if (route === '/api/upload' && m === 'POST') return await handleUpload(body, headers);
    if (route === '/api/status' && m === 'GET') return await handleStatus(headers);
    if (route === '/api/create-checkout-session' && m === 'POST') return await handleCreateCheckoutSession(body);
    if (route === '/api/verify-payment' && m === 'POST') return await handleVerifyPayment(body);
    return err('Not found', 404);
  } catch (e) {
    return err(e?.message || 'Server error', Number(e?.status) >= 400 && Number(e?.status) < 600 ? Number(e.status) : 500);
  }
}

export async function readRequestBody(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    if (Buffer.isBuffer(req.body)) {
      try { return JSON.parse(req.body.toString('utf8')); } catch { return null; }
    }
    if (typeof req.body === 'string') {
      try { return JSON.parse(req.body); } catch { return null; }
    }
    if (typeof req.body === 'object') return req.body;
  }
  if (!req || typeof req.on !== 'function') return null;
  return await new Promise((resolve) => {
    let raw = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 8 * 1024 * 1024) { resolve(null); return; }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!raw) return resolve(null);
      try { resolve(JSON.parse(raw)); } catch { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

export { stripeFormBody };
