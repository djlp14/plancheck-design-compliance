import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.use(express.json({ limit: '2mb' }));

// In-memory audit report store for the local session
const savedReports = [];

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'plancheck-design-compliance' });
});

app.get('/api/reports', (_req, res) => {
  res.json(savedReports);
});

app.post('/api/reports', (req, res) => {
  const { country, scorePct, inputs } = req.body ?? {};
  if (!country || !inputs || typeof scorePct !== 'number') {
    return res.status(400).json({ error: 'Missing required audit fields.' });
  }
  const entry = {
    id: `audit_${Date.now()}`,
    savedAt: new Date().toISOString(),
    country,
    scorePct,
    inputs,
  };
  savedReports.unshift(entry);
  if (savedReports.length > 25) savedReports.pop();
  return res.status(201).json(entry);
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`PlanCheck server listening at http://localhost:${port}`);
});
