/**
 * Vouchcart - Server Entry Point
 */

const app = require('./app');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`[Vouchcart] Server running at http://localhost:${PORT}`);
  console.log(`[Vouchcart] Health check: http://localhost:${PORT}/api/health`);
});

module.exports = server;
