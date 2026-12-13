const mongoose = require('mongoose');

const cleanDocument = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const postSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Post text is required'],
      trim: true,
      maxlength: [5000, 'Post text cannot exceed 5000 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required'],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanDocument },
    toObject: { transform: cleanDocument },
  }
);

// Supports Aggregation Scenario 2 ($lookup on foreignField: 'author') and author-scoped queries
postSchema.index({ author: 1 });

module.exports = mongoose.model('Post', postSchema);
