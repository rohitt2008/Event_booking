/**
 * Creates (or promotes) an admin account and adds sample upcoming events.
 * Safe to run more than once.
 *
 *   npm run seed
 *   ADMIN_EMAIL=me@example.com ADMIN_PASSWORD=supersecret npm run seed
 */
const { loadConfig } = require('../src/config');
const { connectDatabase, disconnectDatabase } = require('../src/db');
const { PasswordHasher } = require('../src/services/passwordHasher');
const { EventService } = require('../src/services/eventService');
const { MongoEventRepository } = require('../src/repositories/mongo/eventRepository');
const { UserModel } = require('../src/repositories/mongo/models');

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days, hour = 18) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const SAMPLE_EVENTS = [
  { code: 'ARIJIT-BLR', name: 'Arijit Singh Live', venue: 'Palace Grounds, Bengaluru', category: 'concert', dateTime: inDays(12, 19), price: 2499, seatsAvailable: 400, description: 'An evening of soulful Bollywood hits under the stars.' },
  { code: 'REACT-IND', name: 'React India Conf', venue: 'Goa Marriott, Goa', category: 'conference', dateTime: inDays(25, 9), price: 3999, seatsAvailable: 250, description: 'Two days of talks on React, performance and the modern web.' },
  { code: 'IPL-MI-CSK', name: 'MI vs CSK', venue: 'Wankhede Stadium, Mumbai', category: 'sports', dateTime: inDays(18, 19), price: 1800, seatsAvailable: 1200, description: 'The El Clásico of Indian cricket.' },
  { code: 'HAMLET-DEL', name: 'Hamlet (Hindi Adaptation)', venue: 'Kamani Auditorium, Delhi', category: 'theatre', dateTime: inDays(8, 19), price: 799, seatsAvailable: 120, description: 'A bold retelling of the classic by an award-winning troupe.' },
  { code: 'STANDUP-PUN', name: 'Stand-up Saturday', venue: 'The Hive, Pune', category: 'comedy', dateTime: inDays(5, 21), price: 499, seatsAvailable: 80, description: 'Five comics, one mic, zero chill.' },
  { code: 'POTTERY-HYD', name: 'Weekend Pottery Workshop', venue: 'Clay Studio, Hyderabad', category: 'workshop', dateTime: inDays(9, 11), price: 1200, seatsAvailable: 3, description: 'Get your hands dirty on the wheel. All materials included.' },
];

async function seed() {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);

  const email = (process.env.ADMIN_EMAIL || 'admin@eventbooking.dev').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const passwordHash = await new PasswordHasher().hash(password);
  await UserModel.updateOne(
    { email },
    { $set: { role: 'admin', passwordHash }, $setOnInsert: { name: 'Admin', email } },
    { upsert: true },
  );
  console.log(`Admin ready: ${email}`);

  const events = new EventService({ eventRepository: new MongoEventRepository() });
  for (const event of SAMPLE_EVENTS) {
    try {
      await events.create(event);
      console.log(`Added event ${event.code}`);
    } catch (error) {
      console.log(`Skipped ${event.code}: ${error.message}`);
    }
  }
}

seed()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
