import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';

  if (!apiKey || apiKey === 'your-elevenlabs-api-key') {
    return res.status(503).json({
      ok: false,
      code: 'MISSING_KEY',
      error: 'ELEVENLABS_API_KEY is not configured in .env.local.',
    });
  }

  const { text } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ ok: false, error: 'Text is required for speech synthesis.' });
  }

  const cleanText = text.trim().slice(0, 1000);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.status === 401 || response.status === 402 || response.status === 403) {
      return res.status(response.status).json({
        ok: false,
        code: response.status === 402 ? 'VOICE_PLAN_RESTRICTED' : 'INVALID_KEY',
        fallback: 'browser',
        error: 'ElevenLabs voice unavailable on current plan. Using Browser Voice.',
      });
    }
    if (response.status === 429) {
      return res.status(429).json({
        ok: false,
        code: 'RATE_LIMIT',
        error: 'ElevenLabs rate limit exceeded.',
      });
    }
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return res.status(502).json({
        ok: false,
        error: `ElevenLabs error (${response.status}): ${errText.slice(0, 200)}`,
      });
    }

    const arrayBuf = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.status(200).send(buffer);
  } catch (err: unknown) {
    clearTimeout(timeout);
    const msg = err instanceof Error ? err.message : 'Network error';
    return res.status(504).json({ ok: false, error: `ElevenLabs network error: ${msg}` });
  }
}
