// Simple in-memory limiter: at most MAX_ATTEMPTS requests per IP in WINDOW_MS.
// Slows down password guessing on /login and spam sign-ups on /register.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map();

const loginLimiter = (req, res, next) => {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const entry = attempts.get(key);

  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(key, { start: now, count: 1 });
    return next();
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    const retryAfter = Math.ceil((entry.start + WINDOW_MS - now) / 1000);
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({ error: 'ลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่' });
  }
  return next();
};

// Drop old entries so the map does not grow forever
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of attempts) {
    if (now - entry.start > WINDOW_MS) attempts.delete(key);
  }
}, WINDOW_MS).unref();

module.exports = loginLimiter;
