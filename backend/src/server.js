const mongoose = require('mongoose');
const { loadConfig } = require('./config');
const { buildContainer } = require('./container');
const { MongoUserRepository } = require('./repositories/mongo/userRepository');
const { MongoEventRepository } = require('./repositories/mongo/eventRepository');
const { MongoBookingRepository } = require('./repositories/mongo/bookingRepository');

async function start() {
  const config = loadConfig();

  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB');

  const { app } = buildContainer({
    userRepository: new MongoUserRepository(),
    eventRepository: new MongoEventRepository(),
    bookingRepository: new MongoBookingRepository(),
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    corsOrigin: config.corsOrigin,
  });

  app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
}

start().catch((error) => {
  console.error('Failed to start the API:', error.message);
  process.exit(1);
});
