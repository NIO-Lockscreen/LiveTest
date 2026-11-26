const { randomBytes, randomUUID } = require('node:crypto');
const { getCache } = require('@vercel/functions');
const QRCode = require('qrcode');

const lifetime = 30 * 60;
const cache = getCache({ namespace: 'render-lab-rooms', keyHashFunction: key => key });

module.exports = async function remote(request, response) {
  response.setHeader('Cache-Control', 'private, no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Use POST.' });
  }

  let origin;
  try {
    origin = new URL(request.headers.origin);
  } catch {
    return response.status(403).json({ error: 'A same-site request is required.' });
  }
  if (!['http:', 'https:'].includes(origin.protocol) || origin.host !== request.headers.host) {
    return response.status(403).json({ error: 'Open the remote on the same site as the player.' });
  }
  if (!request.headers['content-type']?.startsWith('application/json')) {
    return response.status(415).json({ error: 'Use a JSON request.' });
  }

  const { action, room, video } = request.body || {};
  try {
    if (action === 'pair') {
      const token = randomBytes(24).toString('hex');
      const link = origin.origin + '/#remote=' + token;
      const qr = await QRCode.toDataURL(link, { width: 224 });
      await cache.set(token, { expires: Date.now() + lifetime * 1000 }, { ttl: lifetime, name: 'paired player' });
      return response.status(201).json({ room: token, link, qr });
    }
    if (!['read', 'send'].includes(action) || typeof room !== 'string' || !/^[a-f0-9]{48}$/.test(room)) {
      return response.status(400).json({ error: 'Invalid room or command.' });
    }

    const session = await cache.get(room);
    if (!session || session.expires <= Date.now()) {
      return response.status(410).json({ error: 'Pairing expired. Open Phone QR on the player and scan again.' });
    }
    if (action === 'read') return response.json({ command: session.command || null });
    if (typeof video !== 'string' || !/^[\w-]{11}$/.test(video)) {
      return response.status(400).json({ error: 'Choose a single YouTube video.' });
    }

    const command = { id: randomUUID(), video };
    await cache.set(room, { expires: session.expires, command }, {
      ttl: Math.max(1, Math.ceil((session.expires - Date.now()) / 1000)),
      name: 'paired player'
    });
    return response.json({ ok: true });
  } catch {
    return response.status(503).json({ error: 'The phone remote is temporarily unavailable. Try again.' });
  }
};
