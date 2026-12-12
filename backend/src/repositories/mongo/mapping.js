/** Helpers that keep Mongo-specific types (ObjectId, _id, __v) out of the services. */

const OBJECT_ID = /^[a-f0-9]{24}$/i;

/** Mongo throws on malformed ids; the repositories treat them as "not found" instead. */
const isObjectId = (id) => typeof id === 'string' && OBJECT_ID.test(id);

/** Converts a lean Mongo document into a plain domain object with a string id. */
function toDomain(doc) {
  if (!doc) return null;
  const { _id, __v, createdAt, updatedAt, ...rest } = doc;
  const plain = { id: String(_id), ...rest };
  for (const key of ['userId', 'eventId']) {
    if (plain[key] !== undefined) plain[key] = String(plain[key]);
  }
  return plain;
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsIgnoreCase = (text) => ({ $regex: escapeRegex(text), $options: 'i' });

const DUPLICATE_KEY = 11000;
const isDuplicateKeyError = (error) => error?.code === DUPLICATE_KEY;

module.exports = { isObjectId, toDomain, containsIgnoreCase, isDuplicateKeyError };
