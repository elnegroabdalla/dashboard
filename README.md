Realtime Dashboard

This project is a self-contained realtime dashboard demonstrating:

- Live metrics generation (simulated)
- WebSocket-driven visualizations (clients subscribe to the WS feed)
- Alerting engine that evaluates rules and POSTs to configured webhooks

Quick start

1. Install dependencies

```bash
cd "c:/Users/elneg/OneDrive/Desktop/Realtime Dashboard"
npm install
```

2. Start the server

```bash
npm start
```

3. Open the dashboard

Visit http://localhost:3000 in your browser. The page connects to a WebSocket and displays live charts. Use the "Create Alert" form to add alert rules that will POST to any webhook you provide when rules fire.

Files of interest

- `src/server.js` - HTTP + WebSocket server
- `src/metrics-generator.js` - emits simulated metrics
- `src/alert-manager.js` - evaluates rules and sends webhook notifications
- `public/` - frontend assets (HTML/JS/CSS)

Notes and next steps

- This is intentionally simple and easy to extend. You can plug in real metrics sources, persistent storage for alerts, authentication, or integrate with PagerDuty/Slack.
- For production use, add HTTPS, authentication, persistent storage, and rate-limiting.

Run with Docker

If you don't want to install Node locally you can run the project with Docker:

```bash
# build and run
docker compose up --build

# then open http://localhost:3000
```

Local environment note

When I attempted to run `npm install` in the execution environment it failed because Node was not available there. The project files were created successfully in this workspace — to run the server locally either install Node.js (>=16) and run `npm install` + `npm start`, or use the Docker instructions above.
