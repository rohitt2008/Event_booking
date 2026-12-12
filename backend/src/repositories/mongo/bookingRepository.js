const { BookingModel } = require('./models');
const { isObjectId, toDomain } = require('./mapping');

class MongoBookingRepository {
  async create(data) {
    const doc = await BookingModel.create(data);
    return toDomain(doc.toObject());
  }

  async findById(id) {
    if (!isObjectId(id)) return null;
    return toDomain(await BookingModel.findById(id).lean());
  }

  /** Newest booking first. */
  async findByUser(userId) {
    if (!isObjectId(userId)) return [];
    const docs = await BookingModel.find({ userId }).sort({ bookedAt: -1 }).lean();
    return docs.map(toDomain);
  }

  /** Atomic confirmed -> cancelled; returns null if the booking was not confirmed. */
  async cancelIfConfirmed(id, cancelledAt) {
    if (!isObjectId(id)) return null;
    const doc = await BookingModel.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt } },
      { returnDocument: 'after' },
    ).lean();
    return toDomain(doc);
  }
}

module.exports = { MongoBookingRepository };
