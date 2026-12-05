const crypto = require('node:crypto');
const http = require('node:http');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 256 * 1024;
const ALLOWED_ORIGIN = 'https://chatgpt.com';

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT doit être un numéro de port valide.');
}

let pendingItem = null;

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
      sendJson(res, 413, { error: 'Le bloc de code dépasse la taille maximale.' });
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
    sendJson(res, 200, { status: 'ok', pending: pendingItem !== null });
    return;
  }

  if (req.method === 'POST' && req.url === '/send') {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      sendJson(res, 415, { error: 'Le contenu doit être au format JSON.' });
      return;
    }

    readJsonBody(req, res, data => {
      if (typeof data.code !== 'string' || data.code.trim().length === 0) {
        sendJson(res, 400, { error: 'Aucun code Luau valide reçu.' });
        return;
      }

      if (pendingItem) {
        sendJson(res, 409, { error: 'Un bloc attend déjà d’être traité dans Roblox Studio.' });
        return;
      }

      pendingItem = {
        id: crypto.randomBytes(8).toString('hex'),
        code: data.code
      };

      console.log(`[${new Date().toLocaleTimeString()}] Bloc Luau reçu (${pendingItem.id}).`);
      sendJson(res, 200, { status: 'queued', id: pendingItem.id });
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/get') {
    sendJson(res, 200, pendingItem || { id: null, code: null });
    return;
  }

  if (req.method === 'POST' && req.url === '/ack') {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      sendJson(res, 415, { error: 'Le contenu doit être au format JSON.' });
      return;
    }

    readJsonBody(req, res, data => {
      if (!pendingItem || data.id !== pendingItem.id) {
        sendJson(res, 409, { error: 'Le bloc en attente a changé ou a déjà été traité.' });
        return;
      }

      pendingItem = null;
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
