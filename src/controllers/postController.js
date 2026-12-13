const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const createPost = asyncHandler(async (req, res) => {
  const { text } = req.body || {};

  if (typeof text !== 'string' || !text.trim()) {
    throw createHttpError(400, 'Post text is required');
  }

  const post = await Post.create({
    text: text.trim(),
    author: req.user.id,
  });

  res.status(201).json({ data: post });
});

// Aggregation Scenario 2: retrieve all posts belonging to a user via a single $lookup pipeline
const getUserPosts = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, 'Invalid user ID format');
  }

  const userId = new mongoose.Types.ObjectId(id);

  const result = await User.aggregate([
    { $match: { _id: userId } },
    {
      $lookup: {
        from: 'posts',
        localField: '_id',
        foreignField: 'author',
        as: 'posts',
      },
    },
    {
      $project: {
        name: 1,
        email: 1,
        posts: 1,
      },
    },
  ]);

  if (result.length === 0) {
    throw createHttpError(404, 'User not found');
  }

  res.status(200).json({ data: result[0] });
});

module.exports = {
  createPost,
  getUserPosts,
};
