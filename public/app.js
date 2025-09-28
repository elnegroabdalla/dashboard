(() => {
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  const ws = new WebSocket(url);

  const chartConfig = (label, max) => ({
    type: 'line',
    data: { labels: [], datasets: [{ label, data: [], borderColor: 'rgba(99,102,241,0.9)', backgroundColor: 'rgba(99,102,241,0.15)', tension: 0.3 }] },
    options: { responsive: true, animation: false, scales: { x: { display: false }, y: { suggestedMax: max } } }
  });

  const cpuChart = new Chart(document.getElementById('cpuChart').getContext('2d'), chartConfig('CPU %', 100));
  const memoryChart = new Chart(document.getElementById('memoryChart').getContext('2d'), chartConfig('Memory %', 100));
  const requestsChart = new Chart(document.getElementById('requestsChart').getContext('2d'), chartConfig('Requests / min', 500));
  const errorsChart = new Chart(document.getElementById('errorsChart').getContext('2d'), chartConfig('Error rate', 100));

  function pushPoint(chart, label, value, limit = 60) {
    chart.data.labels.push(new Date(label).toLocaleTimeString());
    chart.data.datasets[0].data.push(value);
    while (chart.data.labels.length > limit) { chart.data.labels.shift(); chart.data.datasets[0].data.shift(); }
    chart.update('none');
  }

  ws.addEventListener('open', () => console.log('ws open'));
  ws.addEventListener('message', (ev) => {
    try {
      const m = JSON.parse(ev.data);
      if (m.type === 'metrics') {
        const p = m.payload;
        const ts = p.ts;
        pushPoint(cpuChart, ts, p.metrics.cpu);
        pushPoint(memoryChart, ts, p.metrics.memory);
        pushPoint(requestsChart, ts, p.metrics.requests_per_min);
        pushPoint(errorsChart, ts, p.metrics.error_rate);
      }
      if (m.type === 'alert-created') {
        // append to alerts list
        fetch('/api/alerts').then(r=>r.json()).then(d => renderAlerts(d.alerts));
      }
    } catch (err) { console.warn(err); }
  });

  ws.addEventListener('close', () => console.log('ws closed'));

  // alert form
  const form = document.getElementById('alertForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = {
      name: fd.get('name'),
      metric: fd.get('metric'),
      comparator: fd.get('comparator'),
      threshold: Number(fd.get('threshold')),
      webhook: fd.get('webhook') || undefined,
      cooldownSeconds: Number(fd.get('cooldownSeconds') || 60)
    };

    // send via REST
    const res = await fetch('/api/alerts', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const data = await res.json();
    if (res.ok) {
      renderAlerts(await (await fetch('/api/alerts')).json().then(d=>d.alerts));
      appendFeed(`Created alert ${data.rule.name}`);
      form.reset();
    } else {
      appendFeed(`Failed to create alert: ${data.error || 'unknown'}`);
    }
  });

  function appendFeed(msg) {
    const container = document.getElementById('alertFeed');
    const el = document.createElement('div');
    el.className = 'alert-item';
    el.textContent = `${new Date().toLocaleTimeString()} — ${msg}`;
    container.prepend(el);
  }

  async function renderAlerts(list) {
    const container = document.getElementById('alertsList');
    container.innerHTML = '';
    for (const a of list) {
      const el = document.createElement('div');
      el.className = 'alert-item';
      el.innerHTML = `<strong>${a.name}</strong> — ${a.metric} ${a.comparator} ${a.threshold} ${a.webhook ? `<br/><small>${a.webhook}</small>` : ''}`;
      const del = document.createElement('button');
      del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        await fetch(`/api/alerts/${a.id}`, { method: 'DELETE' });
        renderAlerts((await fetch('/api/alerts').then(r=>r.json())).alerts);
      });
      el.appendChild(del);
      container.appendChild(el);
    }
  }

  // initial load
  fetch('/api/alerts').then(r=>r.json()).then(d=>renderAlerts(d.alerts || []));
})();
