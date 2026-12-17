import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { getDb } from './_lib/db.js';
import { checkMongoRateLimit, getClientIp } from './_lib/rateLimit.js';

const MAX_NAME = 30;
const MAX_WISH = 150;

function sanitizePlainText(value) {
  if (typeof value !== 'string') return '';
  // Strip ASCII control chars except newline/tab, then trim
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function serializeWish(doc) {
  const replies = Array.isArray(doc.replies)
    ? doc.replies.map((r) => ({
        _id: String(r._id || ''),
        name: String(r.name ?? ''),
        text: String(r.text ?? ''),
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
      }))
    : [];

  return {
    _id: String(doc._id),
    name: String(doc.name ?? ''),
    wish: String(doc.wish ?? ''),
    likes: typeof doc.likes === 'number' ? doc.likes : 0,
    replies,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
  };
}

function isValidAdminSecret(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !expected) {
    return false;
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  try {
    const db = await getDb();
    const wishes = db.collection('wishes');

    if (req.method === 'GET') {
      const docs = await wishes
        .find({}, { projection: { name: 1, wish: 1, likes: 1, replies: 1, createdAt: 1 } })
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray();

      return res.status(200).json({ wishes: docs.map(serializeWish) });
    }

    if (req.method === 'POST') {
      const ip = getClientIp(req);
      const limit = await checkMongoRateLimit(db, ip);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSeconds));
        return res.status(429).json({
          error: `Too many wishes! Try again in ${limit.retryAfterSeconds}s.`,
        });
      }

      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const name = sanitizePlainText(body.name);
      const wish = sanitizePlainText(body.wish);

      if (!name || !wish) {
        return res.status(400).json({ error: 'Name and wish are required.' });
      }
      if (name.length > MAX_NAME) {
        return res.status(400).json({ error: `Name must be ${MAX_NAME} characters or fewer.` });
      }
      if (wish.length > MAX_WISH) {
        return res.status(400).json({ error: `Wish must be ${MAX_WISH} characters or fewer.` });
      }

      const doc = {
        name,
        wish,
        likes: 0,
        createdAt: new Date(),
      };

      const result = await wishes.insertOne(doc);
      return res.status(201).json({
        wish: serializeWish({ ...doc, _id: result.insertedId }),
      });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const id = typeof body.id === 'string' ? body.id.trim() : '';

      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid wish id.' });
      }

      if (body.reply && typeof body.reply === 'object') {
        const ip = getClientIp(req);
        const limit = await checkMongoRateLimit(db, ip);
        if (!limit.allowed) {
          res.setHeader('Retry-After', String(limit.retryAfterSeconds));
          return res.status(429).json({
            error: `Too many requests! Try again in ${limit.retryAfterSeconds}s.`,
          });
        }

        const replyName = sanitizePlainText(body.reply.name);
        const replyText = sanitizePlainText(body.reply.text);
        if (!replyName || !replyText) {
          return res.status(400).json({ error: 'Name and reply are required.' });
        }
        if (replyName.length > MAX_NAME || replyText.length > MAX_WISH) {
          return res.status(400).json({ error: 'Reply exceeds character limit.' });
        }

        const replyDoc = {
          _id: new ObjectId(),
          name: replyName,
          text: replyText,
          createdAt: new Date(),
        };

        const updated = await wishes.findOneAndUpdate(
          { _id: new ObjectId(id) },
          { $push: { replies: replyDoc } },
          { returnDocument: 'after' }
        );
        if (!updated) {
          return res.status(404).json({ error: 'Wish not found.' });
        }
        return res.status(200).json({ wish: serializeWish(updated) });
      }

      const delta = body.delta === -1 ? -1 : 1;
      const rawDeviceId = typeof body.deviceId === 'string' ? body.deviceId.trim().slice(0, 80) : '';
      const likerKey = rawDeviceId ? `dev:${rawDeviceId}` : `ip:${getClientIp(req)}`;

      let updated;
      if (delta === 1) {
        updated = await wishes.findOneAndUpdate(
          { _id: new ObjectId(id), likedBy: { $ne: likerKey } },
          {
            $addToSet: { likedBy: likerKey },
            $inc: { likes: 1 },
          },
          { returnDocument: 'after' }
        );
      } else {
        updated = await wishes.findOneAndUpdate(
          { _id: new ObjectId(id), likedBy: likerKey, likes: { $gt: 0 } },
          {
            $pull: { likedBy: likerKey },
            $inc: { likes: -1 },
          },
          { returnDocument: 'after' }
        );
      }

      if (!updated) {
        const existing = await wishes.findOne(
          { _id: new ObjectId(id) },
          { projection: { name: 1, wish: 1, likes: 1, replies: 1, createdAt: 1 } }
        );
        if (!existing) {
          return res.status(404).json({ error: 'Wish not found.' });
        }
        return res.status(200).json({ wish: serializeWish(existing), duplicate: true });
      }

      return res.status(200).json({ wish: serializeWish(updated) });
    }

    if (req.method === 'DELETE') {
      const expectedSecret = process.env.ADMIN_SECRET;
      if (!expectedSecret) {
        return res.status(500).json({ error: 'ADMIN_SECRET is not configured on the server.' });
      }

      const providedSecret = req.headers['x-admin-secret'];
      if (!isValidAdminSecret(providedSecret, expectedSecret)) {
        return res.status(401).json({ error: 'Invalid admin secret.' });
      }

      const id = typeof req.query?.id === 'string' ? req.query.id.trim() : '';
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid wish id.' });
      }

      const result = await wishes.deleteOne({ _id: new ObjectId(id) });
      if (result.deletedCount === 0) {
        return res.status(404).json({ error: 'Wish not found.' });
      }

      return res.status(200).json({ deletedId: id });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('API /api/wishes error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
