const EventEmitter = require('events');

class MetricsGenerator extends EventEmitter {
  constructor(interval = 1000) {
    super();
    this.interval = interval;
    this.timer = null;
    this.state = {
      cpu: 20,
      memory: 40,
      requests_per_min: 50,
      error_rate: 0.5
    };
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), this.interval);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  tick() {
    // simple random-walk simulation with occasional spikes
    const s = this.state;
    s.cpu = Math.max(0, Math.min(100, s.cpu + (Math.random() - 0.5) * 6 + (Math.random() < 0.02 ? 20 * Math.random() : 0)));
    s.memory = Math.max(0, Math.min(100, s.memory + (Math.random() - 0.5) * 4));
    s.requests_per_min = Math.max(0, s.requests_per_min + Math.round((Math.random() - 0.5) * 10 + (Math.random() < 0.03 ? 200 * Math.random() : 0)));
    s.error_rate = Math.max(0, Math.min(100, s.error_rate + (Math.random() - 0.5) * 0.4 + (Math.random() < 0.01 ? 5 * Math.random() : 0)));

    const payload = {
      ts: Date.now(),
      metrics: {
        cpu: Number(s.cpu.toFixed(2)),
        memory: Number(s.memory.toFixed(2)),
        requests_per_min: Number(s.requests_per_min),
        error_rate: Number(s.error_rate.toFixed(2))
      }
    };

    this.emit('metrics', payload);
  }
}

module.exports = MetricsGenerator;
