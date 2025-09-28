const WebSocket = require('ws');
const url = 'ws://localhost:3000';
const ws = new WebSocket(url);
ws.on('open', () => console.log('connected'));
ws.on('message', (m) => {
  try { const d = JSON.parse(m); if (d.type === 'metrics') { console.log('metrics', d.payload.metrics); process.exit(0); } } catch(e){}
});
setTimeout(()=>{ console.error('no metrics received'); process.exit(2); }, 5000);
