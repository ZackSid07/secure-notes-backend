const bcrypt = require('bcryptjs');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination } = require('../utils/paginate');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [data, total] = await Promise.all([
    User.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments({}),
  ]);

  const totalPages = Math.ceil(total / limit);

  res.status(200).json({
    data,
    page,
    limit,
    total,
    totalPages,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, interests } = req.body || {};

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    throw createHttpError(400, 'Name, email, and password are required');
  }

  if (password.length < 6) {
    throw createHttpError(400, 'Password must be at least 6 characters');
  }

  if (role !== undefined && !['user', 'admin'].includes(role)) {
    throw createHttpError(400, 'Role must be either user or admin');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role ?? 'user',
      interests: Array.isArray(interests) ? interests : [],
    });
  } catch (err) {
    if (err.code === 11000) {
      throw createHttpError(409, 'Email is already registered');
    }
    throw err;
  }

  res.status(201).json({ data: user });
});

const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, interests } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      throw createHttpError(400, 'Name must be a non-empty string');
    }
    updates.name = name.trim();
  }

  if (email !== undefined) {
    if (typeof email !== 'string' || !email.trim()) {
      throw createHttpError(400, 'Email must be a non-empty string');
    }
    updates.email = email.trim().toLowerCase();
  }

  if (role !== undefined) {
    if (!['user', 'admin'].includes(role)) {
      throw createHttpError(400, 'Role must be either user or admin');
    }
    if (req.params.id === req.user.id && role === 'user') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        throw createHttpError(400, 'Cannot demote the last remaining admin');
      }
    }
    updates.role = role;
  }

  if (interests !== undefined) {
    if (!Array.isArray(interests) || interests.some((item) => typeof item !== 'string')) {
      throw createHttpError(400, 'Interests must be an array of strings');
    }
    updates.interests = interests;
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError(400, 'Provide name, email, role, or interests to update');
  }

  let user;
  try {
    user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
  } catch (err) {
    if (err.code === 11000) {
      throw createHttpError(409, 'Email is already registered');
    }
    throw err;
  }

  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  res.status(200).json({ data: user });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) {
    throw createHttpError(400, 'Admins cannot delete their own account');
  }

  const user = await User.findByIdAndDelete(req.params.id);

  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  res.status(200).json({ message: 'User deleted successfully' });
});

// Aggregation Scenario 1: group users by interests using a single aggregate() call
const groupUsersByInterests = asyncHandler(async (req, res) => {
  const result = await User.aggregate([
    { $unwind: '$interests' },
    {
      $group: {
        _id: '$interests',
        users: { $push: { id: '$_id', name: '$name' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  res.status(200).json({ data: result });
});

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  groupUsersByInterests,
};
