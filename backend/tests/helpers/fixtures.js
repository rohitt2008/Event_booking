/** A fixed "now" so date-based rules are deterministic. */
const NOW = new Date('2027-01-15T10:00:00.000Z');

const fixedClock = (now = NOW) => ({ now: () => new Date(now) });

const daysFromNow = (days, from = NOW) => new Date(from.getTime() + days * 24 * 60 * 60 * 1000);

/** Builds a valid event payload; override any field per test. */
function eventInput(overrides = {}) {
  return {
    code: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'Jawaharlal Nehru Stadium, Delhi',
    category: 'concert',
    dateTime: daysFromNow(30).toISOString(),
    price: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

module.exports = { NOW, fixedClock, daysFromNow, eventInput };
