const { UserModel } = require('./models');
const { isObjectId, toDomain, isDuplicateKeyError } = require('./mapping');
const { ConflictError } = require('../../errors');

class MongoUserRepository {
  async create(data) {
    try {
      const doc = await UserModel.create(data);
      return toDomain(doc.toObject());
    } catch (error) {
      // A second request with the same email can slip past the service's check.
      if (isDuplicateKeyError(error)) throw new ConflictError('An account with this email already exists');
      throw error;
    }
  }

  async findByEmail(email) {
    return toDomain(await UserModel.findOne({ email }).lean());
  }

  async findById(id) {
    if (!isObjectId(id)) return null;
    return toDomain(await UserModel.findById(id).lean());
  }
}

module.exports = { MongoUserRepository };
