const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const { requestIdMiddleware, apiRateLimiter } = require('./middleware/security');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const apiV1Router = require('./routes');

function createApp() {
  const app = express();

  // EJS View Engine for /dashboard, /portal, and /docs
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  // Security & Observability Middleware
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (env.NODE_ENV !== 'production') return cb(null, true);
        if (env.CORS_ORIGINS.includes(origin) || env.CORS_ORIGINS.includes('*')) return cb(null, true);
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Rate limiting on API routes
  app.use(env.API_V1_PREFIX, apiRateLimiter);

  // Mount API v1
  app.use(env.API_V1_PREFIX, apiV1Router);

  // EJS Developer Control Hub
  const renderDashboard = (_req, res) => {
    res.render('dashboard', {
      appName: env.APP_NAME,
      version: env.APP_VERSION,
      env: env.NODE_ENV,
      apiPrefix: env.API_V1_PREFIX,
      rateLimit: env.RATE_LIMIT_PER_MINUTE,
    });
  };
  app.get('/dashboard', renderDashboard);
  app.get('/portal', renderDashboard);

  // EJS API Reference
  const apiGroups = [
    {
      name: 'Auth & Profile',
      endpoints: [
        { method: 'POST', path: '/auth/register', desc: 'Register customer account' },
        { method: 'POST', path: '/auth/login', desc: 'Sign in & receive JWT' },
        { method: 'GET', path: '/auth/me', desc: 'Current user profile' },
        { method: 'POST', path: '/auth/change-password', desc: 'Update password' },
      ],
    },
    {
      name: 'Catalog & Wishlist',
      endpoints: [
        { method: 'GET', path: '/categories', desc: 'List active categories' },
        { method: 'GET', path: '/products', desc: 'Paginated catalog with search & ratings' },
        { method: 'POST', path: '/products', desc: 'Admin create product' },
        { method: 'GET', path: '/wishlist', desc: 'User wishlist items' },
      ],
    },
    {
      name: 'Cart, Orders & Payments',
      endpoints: [
        { method: 'GET', path: '/cart', desc: 'Get shopping cart' },
        { method: 'POST', path: '/orders', desc: 'Place authenticated order' },
        { method: 'POST', path: '/orders/guest', desc: 'Place guest order' },
        { method: 'GET', path: '/orders/guest/track', desc: 'Track order by order_number' },
        { method: 'GET', path: '/orders/admin/list', desc: 'Admin/Staff Kanban orders' },
        { method: 'PATCH', path: '/orders/:id/status', desc: 'Advance order status' },
      ],
    },
    {
      name: 'POS, Custom Cakes, Inventory & Analytics',
      endpoints: [
        { method: 'GET', path: '/pos/barcode/:code', desc: 'POS barcode/SKU lookup' },
        { method: 'POST', path: '/pos/sales', desc: 'Complete POS counter sale' },
        { method: 'POST', path: '/custom-cakes', desc: 'Submit custom cake request' },
        { method: 'GET', path: '/inventory', desc: 'Branch stock levels & low-stock alerts' },
        { method: 'GET', path: '/analytics/dashboard', desc: 'Admin executive KPIs' },
        { method: 'GET', path: '/settings', desc: 'Store configuration' },
      ],
    },
  ];
  const renderDocs = (_req, res) => {
    res.render('docs', {
      appName: env.APP_NAME,
      version: env.APP_VERSION,
      apiPrefix: env.API_V1_PREFIX,
      groups: apiGroups,
    });
  };
  app.get('/docs', renderDocs);
  app.get(`${env.API_V1_PREFIX}/docs`, renderDocs);

  // Serve built React frontend in production if frontend/dist exists
  const frontendDist = path.resolve(__dirname, '..', '..', '..', 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path === '/dashboard' || req.path === '/portal' || req.path === '/docs') {
        return next();
      }
      return res.sendFile(path.join(frontendDist, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      const accept = req.headers.accept || '';
      if (accept.includes('text/html') && !accept.includes('*/*')) {
        return renderDashboard(req, res);
      }
      return res.json({
        message: `Welcome to ${env.APP_NAME} API`,
        status: 'healthy',
        version: env.APP_VERSION,
        environment: env.NODE_ENV,
        docs_url: `${env.API_V1_PREFIX}/docs`,
        dashboard_url: '/dashboard',
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
