#!/usr/bin/env node
// Serveur statique minimal pour développer : node scripts/serveur.mjs [port]
// (Les modules ES et le service worker ne marchent pas en file://.)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const PORT = Number(process.argv[2] ?? 8000);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.md': 'text/plain; charset=utf-8',
};

createServer(async (req, res) => {
  let chemin = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let fichier = join(RACINE, chemin);
  try {
    if ((await stat(fichier)).isDirectory()) fichier = join(fichier, 'index.html');
    const corps = await readFile(fichier);
    res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(corps);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Introuvable');
  }
}).listen(PORT, () => console.log(`Dialingo : http://localhost:${PORT}/`));
