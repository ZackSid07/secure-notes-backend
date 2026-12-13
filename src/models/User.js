const mongoose = require('mongoose');

const stripSensitive = (_doc, ret) => {
  delete ret.passwordHash;
  delete ret.__v;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    interests: {
      type: [String],
      default: [],
      set: (arr) =>
        Array.isArray(arr)
          ? [...new Set(arr.map((item) => String(item).trim()).filter(Boolean))]
          : [],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: stripSensitive },
    toObject: { transform: stripSensitive },
  }
);

// Unique index on email for login lookup and duplicate enforcement
userSchema.index({ email: 1 }, { unique: true });
// Multikey index on interests for Aggregation Scenario 1 ($unwind + $group)
userSchema.index({ interests: 1 });

module.exports = mongoose.model('User', userSchema);
