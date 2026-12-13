const mongoose = require('mongoose');

const cleanDocument = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    body: {
      type: String,
      required: [true, 'Body is required'],
      trim: true,
      maxlength: [10000, 'Body cannot exceed 10000 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanDocument },
    toObject: { transform: cleanDocument },
  }
);

// Compound index supporting a user's paginated note list sorted newest-first
noteSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Note', noteSchema);
