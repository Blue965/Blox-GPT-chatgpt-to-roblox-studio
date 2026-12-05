const crypto = require('node:crypto');
const http = require('node:http');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 256 * 1024;
const MAX_BATCH_ITEMS = 25;
const MAX_PENDING_ITEMS = 50;
const ALLOWED_ORIGIN = 'https://chatgpt.com';

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT doit être un numéro de port valide.');
}

const pendingItems = [];

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, res, callback) {
  let body = '';
  let bodyBytes = 0;
  let tooLarge = false;

  req.on('data', chunk => {
    bodyBytes += Buffer.byteLength(chunk);
    if (bodyBytes > MAX_BODY_BYTES) {
      tooLarge = true;
      return;
    }

    body += chunk;
  });

  req.on('end', () => {
    if (tooLarge) {
      sendJson(res, 413, { error: 'La sélection dépasse la taille maximale.' });
      return;
    }

    try {
      callback(JSON.parse(body));
    } catch (error) {
      sendJson(res, 400, { error: 'JSON invalide.' });
    }
  });
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && origin !== ALLOWED_ORIGIN) {
    sendJson(res, 403, { error: 'Origine non autorisée.' });
    return;
  }

  res.setHeader('Vary', 'Origin');
  if (origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { status: 'ok', pending: pendingItems.length > 0, pendingCount: pendingItems.length });
    return;
  }

  if (req.method === 'POST' && req.url === '/send') {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      sendJson(res, 415, { error: 'Le contenu doit être au format JSON.' });
      return;
    }

    readJsonBody(req, res, data => {
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        sendJson(res, 400, { error: 'Objet JSON invalide.' });
        return;
      }

      const requestedItems = Array.isArray(data.items) ? data.items : [{ code: data.code }];
      if (requestedItems.length === 0 || requestedItems.length > MAX_BATCH_ITEMS) {
        sendJson(res, 400, { error: `Sélectionne entre 1 et ${MAX_BATCH_ITEMS} blocs de code.` });
        return;
      }

      if (requestedItems.some(item => (
        !item
        || typeof item.code !== 'string'
        || item.code.trim().length === 0
      ))) {
        sendJson(res, 400, { error: 'Chaque bloc doit contenir du code Luau.' });
        return;
      }

      if (pendingItems.length + requestedItems.length > MAX_PENDING_ITEMS) {
        sendJson(res, 429, { error: 'La file Studio est pleine. Traite les blocs en attente avant d’en ajouter.' });
        return;
      }

      const queuedItems = requestedItems.map(item => ({
        id: crypto.randomBytes(8).toString('hex'),
        code: item.code
      }));
      pendingItems.push(...queuedItems);

      console.log(`[${new Date().toLocaleTimeString()}] ${queuedItems.length} bloc(s) Luau ajouté(s) à la file.`);
      sendJson(res, 200, {
        status: 'queued',
        count: queuedItems.length,
        ids: queuedItems.map(item => item.id)
      });
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/get') {
    sendJson(res, 200, pendingItems[0] || { id: null, code: null });
    return;
  }

  if (req.method === 'POST' && req.url === '/ack') {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      sendJson(res, 415, { error: 'Le contenu doit être au format JSON.' });
      return;
    }

    readJsonBody(req, res, data => {
      if (!data || typeof data.id !== 'string' || !pendingItems[0] || data.id !== pendingItems[0].id) {
        sendJson(res, 409, { error: 'Le bloc en attente a changé ou a déjà été traité.' });
        return;
      }

      pendingItems.shift();
      sendJson(res, 200, { status: 'acknowledged' });
    });
    return;
  }

  sendJson(res, 404, { error: 'Route introuvable.' });
});

server.on('error', error => {
  console.error(`Impossible de démarrer le pont local : ${error.message}`);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Pont Roblox en écoute sur http://${HOST}:${PORT}`);
  console.log('Garde cette fenêtre ouverte pendant que tu utilises le plugin Studio.');
});
