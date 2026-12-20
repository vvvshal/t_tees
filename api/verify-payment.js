import { handleApi, readRequestBody } from '../lib/api-router.js';

export default async function handler(req, res) {
  const body = await readRequestBody(req);
  const result = await handleApi('/api/verify-payment', req.method, req.headers, body);
  res.status(result.status).json(result.body);
}
