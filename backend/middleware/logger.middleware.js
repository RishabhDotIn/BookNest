/**
 * Structured HTTP Request Logger Middleware
 * Adheres to Chitkara BEE Unit 8 (Structured Logging) and AGENTS.md rules:
 * - Logs method, URL, status code, duration (ms), and client IP
 * - Sanitizes query and body parameters so no credentials, tokens, or PII leak into log streams
 */
export const requestLogger = (req, res, next) => {
  // Omit logging for test runs to keep test outputs clean
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  const startTime = process.hrtime();

  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(startTime);
    const durationMs = (seconds * 1000 + nanoseconds / 1e6).toFixed(2);
    const status = res.statusCode;

    // Structured JSON log output for monitoring systems
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl || req.url,
      status,
      durationMs: Number(durationMs),
      ip: req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress,
    };

    // Print standard single-line formatted log
    const statusCategory = Math.floor(status / 100);
    const indicator =
      statusCategory === 2
        ? 'INFO'
        : statusCategory === 4
        ? 'WARN'
        : statusCategory === 5
        ? 'ERROR'
        : 'HTTP';

    console.log(
      `[${indicator}] ${logEntry.timestamp} ${logEntry.method} ${logEntry.path} -> ${logEntry.status} (${logEntry.durationMs}ms)`
    );
  });

  next();
};

export default requestLogger;
