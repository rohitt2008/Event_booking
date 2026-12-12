const os = require('os');
const mongoose = require('mongoose');

/**
 * Connects Mongoose to MongoDB.
 *
 * The MongoDB driver loads Node's `os` module with a dynamic import() to build
 * the handshake metadata. Inside Jest's VM sandbox that import fails silently,
 * the driver sends an empty metadata document and the server rejects the
 * connection ("Missing required sub-document 'driver'"). Passing the module in
 * explicitly makes the connection behave the same in tests and production.
 */
function connectDatabase(uri, options = {}) {
  return mongoose.connect(uri, { runtimeAdapters: { os }, ...options });
}

function disconnectDatabase() {
  return mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase };
