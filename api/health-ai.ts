import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GroqServiceError, verifyGroqModel } from './lib/groqService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const info = await verifyGroqModel();
    return res.status(200).json({
      status: 'ok',
      groq_connected: true,
      model_available: info.available,
      model: info.model,
      base_url: info.baseUrl,
    });
  } catch (err: unknown) {
    if (err instanceof GroqServiceError) {
      return res.status(err.statusCode).json({
        status: 'error',
        groq_connected: false,
        code: err.code,
        error: err.message,
      });
    }
    return res.status(500).json({ status: 'error', groq_connected: false, error: 'Unknown error' });
  }
}
