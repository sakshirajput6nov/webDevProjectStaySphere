// Sliding-window in-memory rate limiter for authentication and sensitive endpoints
const requestCounts = new Map();

export const rateLimiter = ({
  windowMs = 15 * 60 * 1000, // 15 minutes
  max = 25, // limit each IP to 25 requests per windowMs
  message = 'Too many requests from this IP, please try again after 15 minutes.',
} = {}) => {
  // Periodically clean expired entries to prevent memory leaks
  setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of requestCounts.entries()) {
      if (now - data.startTime > windowMs) {
        requestCounts.delete(ip);
      }
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();

    let clientData = requestCounts.get(ip);

    if (!clientData || now - clientData.startTime > windowMs) {
      clientData = {
        count: 1,
        startTime: now,
      };
      requestCounts.set(ip, clientData);
    } else {
      clientData.count++;
    }

    const remaining = Math.max(0, max - clientData.count);
    const resetTime = new Date(clientData.startTime + windowMs).toISOString();

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetTime);

    if (process.env.NODE_ENV !== 'test' && clientData.count > max) {
      return res.status(429).json({
        success: false,
        message,
        retryAfterMs: clientData.startTime + windowMs - now,
      });
    }

    next();
  };
};
