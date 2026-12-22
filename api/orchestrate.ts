import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimit, runOrchestrator } from './lib/orchestrator';
import { GroqServiceError } from './lib/groqService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const clientIp = String(req.headers['x-forwarded-for'] || 'local');
  if (!checkRateLimit(clientIp, 30)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded. Please wait a minute.' });
  }

  const { message, history, timetableContext } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ ok: false, error: 'Message is required.' });
  }

  try {
    const result = await runOrchestrator(
      message.trim(),
      Array.isArray(history) ? history : [],
      typeof timetableContext === 'string' ? timetableContext : undefined
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (err: unknown) {
    if (err instanceof GroqServiceError) {
      return res.status(err.statusCode).json({ ok: false, error: err.message, code: err.code });
    }
    return res.status(500).json({ ok: false, error: 'Orchestrator error.' });
  }
}
