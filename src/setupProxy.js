const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function setupProxy(app) {
  app.use(createProxyMiddleware(['/api', '/uploads/equipment'], {
    target: process.env.BACKEND_PROXY_TARGET || 'http://127.0.0.1:18080',
  }));
};
