const session = require('express-session');
const { env } = require('../config/env');

const sharedStore = new session.MemoryStore();

const sessionOptions = {
  store: sharedStore,
  secret: env.adminCookieSecret,
  name: 'khalty-admin-session',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
};

const sharedSessionMiddleware = session(sessionOptions);

function requireAdminAuth(req, res, next) {
  if (req.session && req.session.adminUser) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
}

module.exports = {
  sessionOptions,
  sharedSessionMiddleware,
  requireAdminAuth,
};
