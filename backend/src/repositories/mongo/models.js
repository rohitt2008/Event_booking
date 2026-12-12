const mongoose = require('mongoose');
const { CATEGORIES } = require('../../domain/eventRules');

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true },
);

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    dateTime: { type: Date, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
  },
  { timestamps: true },
);

/** Copy of the event's details taken when the booking was made. */
const eventSnapshotSchema = new Schema(
  {
    id: String,
    code: String,
    name: String,
    venue: String,
    category: String,
    dateTime: Date,
  },
  { _id: false, id: false },
);

const bookingSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    bookedAt: { type: Date, required: true },
    cancelledAt: { type: Date },
    event: eventSnapshotSchema,
  },
  { timestamps: true },
);

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

module.exports = {
  UserModel: model('User', userSchema),
  EventModel: model('Event', eventSchema),
  BookingModel: model('Booking', bookingSchema),
};
