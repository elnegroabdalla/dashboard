const path = require('path');
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const MetricsGenerator = require('./metrics-generator');
const AlertManager = require('./alert-manager');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const metrics = new MetricsGenerator(1000);
const alertManager = new AlertManager();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// REST API for alerts
app.get('/api/alerts', (req, res) => {
  res.json({ alerts: alertManager.list() });
});

app.post('/api/alerts', (req, res) => {
  const { name, metric, comparator, threshold, webhook, cooldownSeconds } = req.body;
  if (!name || !metric || !comparator || threshold === undefined) {
    return res.status(400).json({ error: 'missing required fields: name, metric, comparator, threshold' });
  }
  const rule = alertManager.create({ name, metric, comparator, threshold, webhook, cooldownSeconds });
  res.status(201).json({ rule });
});

app.delete('/api/alerts/:id', (req, res) => {
  const ok = alertManager.delete(req.params.id);
  res.json({ deleted: ok });
});

// Simple ping
app.get('/health', (req, res) => res.json({ ok: true }));

wss.on('connection', (ws, req) => {
  console.log('WS client connected');

  // send initial welcome and current snapshot
  ws.send(JSON.stringify({ type: 'welcome', ts: Date.now() }));

  const onMetrics = (payload) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'metrics', payload }));
    }
  };

  metrics.on('metrics', onMetrics);

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg.toString());
      if (data.type === 'subscribe') {
        // no-op for now, we send all metrics
      }
      if (data.type === 'create-alert') {
        const { name, metric, comparator, threshold, webhook, cooldownSeconds } = data;
        const rule = alertManager.create({ name, metric, comparator, threshold, webhook, cooldownSeconds });
        ws.send(JSON.stringify({ type: 'alert-created', rule }));
      }
    } catch (err) {
      console.warn('Bad WS message', err);
    }
  });

  ws.on('close', () => {
    metrics.removeListener('metrics', onMetrics);
    console.log('WS client disconnected');
  });
});

// feed metrics to alert manager and broadcast
metrics.on('metrics', (payload) => {
  alertManager.evaluate(payload);
  // also broadcast to all clients (already handled per-connection above), but we'll keep this to ensure all receive
  wss.clients.forEach((c) => {
    if (c.readyState === WebSocket.OPEN) {
      c.send(JSON.stringify({ type: 'metrics', payload }));
    }
  });
});

metrics.start();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
