require('dotenv').config();

/** Reads configuration from environment variables and fails fast on missing values. */
function loadConfig(env = process.env) {
  const required = ['MONGODB_URI', 'JWT_SECRET'];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')} (see backend/.env.example)`);
  }
  return {
    port: Number(env.PORT) || 5000,
    mongoUri: env.MONGODB_URI,
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '1d',
    corsOrigin: env.CORS_ORIGIN || '*',
  };
}

module.exports = { loadConfig };
