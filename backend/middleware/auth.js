const jwt = require('jsonwebtoken');
const { getDb } = require('../../database/db');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'codealpha_fallback_dev_secret_change_me';
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in to continue.'
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      error: 'Authentication token is missing.'
    });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(payload.userId);

    if (!user) {
      return res.status(401).json({
        error: 'Session is no longer valid. Please sign in again.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Your session has expired. Please sign in again.'
        : 'Invalid authentication token. Please sign in again.';
    return res.status(401).json({ error: message });
  }
}

module.exports = {
  authenticateToken,
  getJwtSecret
};
