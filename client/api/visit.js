// Vercel calls this once a day (see vercel.json). It asks the server for two things that need the database,
// because the free database pauses after a week without questions. GitHub does the same in daily.yml,
// but it stops scheduled jobs when nothing has changed in the repository for 60 days. This one keeps going.
export const config = { maxDuration: 60 };

const API = process.env.VITE_API_URL || 'https://thoughttrace.onrender.com';

export default async function visit(req, res) {
  try {
    const health = await fetch(`${API}/health`, { signal: AbortSignal.timeout(50000) }).then((r) => r.json()); // it may have to wake up first
    const stats = await fetch(`${API}/stats`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json());
    res.status(health.database === 'up' ? 200 : 503).json({ health, pages: stats.pages });
  } catch (error) {
    res.status(503).json({ error: error.message });
  }
}
