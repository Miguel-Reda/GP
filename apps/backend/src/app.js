const express = require('express');
const path = require('node:path');
const { createRouter } = require('./http/router');
const { notFound } = require('./http/not-found');
const { errorHandler } = require('./http/error-handler');
const { createAdminRouter } = require('./admin/setup');
const { createAdminApiRouter } = require('./admin/api');

const publicAssetsPath = path.join(__dirname, '..', 'public', 'assets');

function createApp({ configureApp, routerOptions } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.disable('etag');
  app.use((req, res, next) => {
    const requestedHeaders = req.headers['access-control-request-headers'];

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Expose-Headers',
      'X-Khalty-Email-Verification-Token, X-Khalty-Password-Reset-Token'
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      typeof requestedHeaders === 'string' && requestedHeaders.length > 0
        ? requestedHeaders
        : 'Content-Type, Authorization, Idempotency-Key'
    );
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }

    next();
  });

  app.use('/admin-api', createAdminApiRouter());
  app.use('/admin', createAdminRouter());

  app.use('/assets', express.static(publicAssetsPath));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: false, limit: '5mb' }));
  app.use(createRouter(routerOptions));

  if (typeof configureApp === 'function') {
    configureApp(app);
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
