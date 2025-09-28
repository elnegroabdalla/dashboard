const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');

class AlertManager {
  constructor() {
    this.rules = new Map();
  }

  list() {
    return Array.from(this.rules.values());
  }

  create(rule) {
    // rule: { name, metric, comparator, threshold, webhook }
    const id = uuidv4();
    const r = Object.assign({ id, enabled: true, lastFired: null }, rule);
    this.rules.set(id, r);
    return r;
  }

  delete(id) {
    return this.rules.delete(id);
  }

  evaluate(metricPayload) {
    // metricPayload: { ts, metrics }
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;
      const v = metricPayload.metrics[rule.metric];
      if (v === undefined) continue;

      let fired = false;
      switch (rule.comparator) {
        case '>': fired = v > rule.threshold; break;
        case '>=': fired = v >= rule.threshold; break;
        case '<': fired = v < rule.threshold; break;
        case '<=': fired = v <= rule.threshold; break;
        case '==': fired = v == rule.threshold; break;
        default: fired = false;
      }

      if (fired) {
        // basic rate-limiting: don't fire repeatedly within cooldown
        const cooldown = rule.cooldownSeconds || 60;
        const now = Date.now();
        if (!rule.lastFired || (now - rule.lastFired) / 1000 >= cooldown) {
          rule.lastFired = now;
          this.fire(rule, metricPayload, v).catch(err => console.error('Alert send failed', err));
        }
      }
    }
  }

  async fire(rule, payload, value) {
    const body = {
      alertId: rule.id,
      name: rule.name,
      metric: rule.metric,
      comparator: rule.comparator,
      threshold: rule.threshold,
      value,
      ts: payload.ts,
      metrics: payload.metrics
    };

    if (!rule.webhook) {
      console.warn('No webhook for rule', rule.id);
      return;
    }

    try {
      const res = await fetch(rule.webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        timeout: 5000
      });
      if (!res.ok) {
        console.warn('Webhook returned non-ok', res.status);
      }
    } catch (err) {
      console.error('Failed to POST webhook', err.message || err);
    }
  }
}

module.exports = AlertManager;
