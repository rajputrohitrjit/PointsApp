import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

const HISTORY_KEY = 'ledger:history';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const history = (await redis.get(HISTORY_KEY)) || [];
      res.status(200).json({ history });
    } catch (err) {
      console.error('Redis read failed', err);
      res.status(500).json({ error: 'Failed to load history' });
    }
    return;
  }

  if (req.method === 'POST') {
    try {
      const { history } = req.body || {};
      if (!Array.isArray(history)) {
        res.status(400).json({ error: 'history must be an array' });
        return;
      }
      await redis.set(HISTORY_KEY, history);
      res.status(200).json({ ok: true });
    } catch (err) {
      console.error('Redis write failed', err);
      res.status(500).json({ error: 'Failed to save history' });
    }
    return;
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).json({ error: 'Method not allowed' });
}
