import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkGLMHealth, GLMServiceError } from './lib/glmService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const health = await checkGLMHealth();
    return res.status(200).json({
      status: 'ok',
      glm_connected: health.connected,
      model: health.model,
      base_url: health.baseUrl,
    });
  } catch (err: unknown) {
    if (err instanceof GLMServiceError) {
      return res.status(err.statusCode).json({
        status: 'error',
        glm_connected: false,
        code: err.code,
        error: err.message,
      });
    }
    return res.status(500).json({ status: 'error', glm_connected: false, error: 'Unknown error' });
  }
}
