/**
 * In-memory sliding-window rate limiter for sensitive authentication endpoints.
 * Guards against brute-force password guessing and registration spam.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000, // 15 minutes
  maxRequests = 50,
  message = 'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
} = {}) => {
  const requests = new Map(); // ip -> Array of timestamps

  // Periodic cleanup of stale IP records every 5 minutes
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of requests.entries()) {
      const recent = timestamps.filter((t) => now - t < windowMs);
      if (recent.length === 0) {
        requests.delete(ip);
      } else {
        requests.set(ip, recent);
      }
    }
  }, 5 * 60 * 1000);

  // Unref interval so it doesn't prevent Node process exit
  if (cleanupInterval.unref) cleanupInterval.unref();

  return (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const now = Date.now();

    const timestamps = requests.get(ip) || [];
    const recent = timestamps.filter((t) => now - t < windowMs);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.ceil((windowMs - (now - oldest)) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);

      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
          retryAfterSeconds,
        },
      });
    }

    recent.push(now);
    requests.set(ip, recent);
    next();
  };
};

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30, // 30 login/register attempts per 15 minutes
});

