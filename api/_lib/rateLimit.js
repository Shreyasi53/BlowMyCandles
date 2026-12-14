const WINDOW_SECONDS = 600; // 10-minute window
const MAX_POSTS_PER_WINDOW = 5;

let ttlIndexReady = false;

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export async function checkMongoRateLimit(db, ip) {
  const collection = db.collection('rate_limits');

  if (!ttlIndexReady) {
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    ttlIndexReady = true;
  }

  const nowMs = Date.now();
  const windowMs = WINDOW_SECONDS * 1000;
  const windowId = Math.floor(nowMs / windowMs);
  const key = `wish:${ip}:${windowId}`;
  const windowEndMs = (windowId + 1) * windowMs;
  const expiresAt = new Date(windowEndMs + 60_000);

  const doc = await collection.findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt },
    },
    {
      upsert: true,
      returnDocument: 'after',
    }
  );

  const count = doc?.count ?? 1;
  if (count > MAX_POSTS_PER_WINDOW) {
    const retryAfterSeconds = Math.max(1, Math.ceil((windowEndMs - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}
