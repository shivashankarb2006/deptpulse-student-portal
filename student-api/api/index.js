const { validateEnv } = require('../config/env');
const { createApp } = require('../app');

const app = createApp();

module.exports = (req, res) => {
  try {
    validateEnv({ requireMongo: true });
  } catch (error) {
    console.error('[CONFIG_ERROR]', error.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        success: false,
        message: 'Server environment is not properly configured.'
      })
    );
    return;
  }
  return app(req, res);
};
