const { EventModel } = require('./models');
const { isObjectId, toDomain, containsIgnoreCase, isDuplicateKeyError } = require('./mapping');
const { ConflictError } = require('../../errors');

const AFTER_UPDATE = { returnDocument: 'after', runValidators: true };

/** Translates the repository's search criteria into a Mongo filter. */
function toFilter(c = {}) {
  const filter = {};
  const dateTime = {};
  if (c.startsAfter) dateTime.$gt = c.startsAfter;
  if (c.from) dateTime.$gte = c.from;
  if (c.to) dateTime.$lte = c.to;
  if (Object.keys(dateTime).length) filter.dateTime = dateTime;

  if (c.nameContains) filter.name = containsIgnoreCase(c.nameContains);
  if (c.venueContains) filter.venue = containsIgnoreCase(c.venueContains);
  if (c.category) filter.category = c.category;

  const price = {};
  if (c.minPrice !== undefined) price.$gte = c.minPrice;
  if (c.maxPrice !== undefined) price.$lte = c.maxPrice;
  if (Object.keys(price).length) filter.price = price;

  return filter;
}

class MongoEventRepository {
  async create(data) {
    try {
      const doc = await EventModel.create(data);
      return toDomain(doc.toObject());
    } catch (error) {
      throw translateDuplicate(error, data.code);
    }
  }

  async findById(id) {
    if (!isObjectId(id)) return null;
    return toDomain(await EventModel.findById(id).lean());
  }

  async findByCode(code) {
    return toDomain(await EventModel.findOne({ code }).lean());
  }

  async find(criteria) {
    const docs = await EventModel.find(toFilter(criteria)).sort({ dateTime: 1 }).lean();
    return docs.map(toDomain);
  }

  async update(id, changes) {
    if (!isObjectId(id)) return null;
    try {
      return toDomain(await EventModel.findByIdAndUpdate(id, { $set: changes }, AFTER_UPDATE).lean());
    } catch (error) {
      throw translateDuplicate(error, changes.code);
    }
  }

  async delete(id) {
    if (!isObjectId(id)) return false;
    const result = await EventModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

  async incrementSeats(id, seats) {
    if (!isObjectId(id)) return null;
    return toDomain(await EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, AFTER_UPDATE).lean());
  }

  /**
   * Atomically takes `seats` only if at least that many remain. The condition
   * and the decrement happen in one database operation, so concurrent
   * bookings cannot oversell. Returns null when there were not enough seats.
   */
  async decrementSeatsIfAvailable(id, seats) {
    if (!isObjectId(id)) return null;
    const doc = await EventModel.findOneAndUpdate(
      { _id: id, seatsAvailable: { $gte: seats } },
      { $inc: { seatsAvailable: -seats } },
      AFTER_UPDATE,
    ).lean();
    return toDomain(doc);
  }
}

function translateDuplicate(error, code) {
  return isDuplicateKeyError(error) ? new ConflictError(`An event with code ${code} already exists`) : error;
}

module.exports = { MongoEventRepository };
