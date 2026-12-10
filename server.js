const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/firebase-blueprint.json',
  '/firestore.rules',
  '/.gitignore'
]);

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (BLOCKED_FILES.has(reqPath) || reqPath.endsWith('.rules') || reqPath.startsWith('/.')) {
    return res.status(404).send('Not found');
  }
  next();
});

app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
