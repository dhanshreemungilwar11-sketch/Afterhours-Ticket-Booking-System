const app = require('./app');
const config = require('./config/environment');
const { pool } = require('./config/database');

const server = app.listen(config.port, () => {
  console.log(`AFTERHOURS API listening on port ${config.port} (${config.env})`);
});

// Close cleanly on Ctrl+C or when the host stops the service.
function shutdown(signal) {
  console.log(`${signal} received, shutting down.`);
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
