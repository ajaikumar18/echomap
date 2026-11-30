// Vercel entry point: wraps the existing Express app as a serverless function.
// Note: Vercel functions are stateless, so chains saved in memory may reset
// between requests. For a reliable demo use Render/Railway (Docker) instead.
const { createApp } = require('../server');
module.exports = createApp();
