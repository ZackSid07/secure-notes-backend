const Note = require('../models/Note');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination } = require('../utils/paginate');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const buildNoteFilter = (noteId, user) =>
  user.role === 'admin' ? { _id: noteId } : { _id: noteId, owner: user.id };

const createNote = asyncHandler(async (req, res) => {
  const { title, body } = req.body || {};

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof body !== 'string' ||
    !body.trim()
  ) {
    throw createHttpError(400, 'Title and body are required');
  }

  const note = await Note.create({
    title: title.trim(),
    body: body.trim(),
    owner: req.user.id,
  });

  res.status(201).json({ data: note });
});

const listNotes = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { owner: req.user.id };

  const [data, total] = await Promise.all([
    Note.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Note.countDocuments(filter),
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

const listAllNotes = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [data, total] = await Promise.all([
    Note.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Note.countDocuments({}),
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

const getNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne(buildNoteFilter(req.params.id, req.user));

  if (!note) {
    throw createHttpError(404, 'Note not found');
  }

  res.status(200).json({ data: note });
});

const updateNote = asyncHandler(async (req, res) => {
  const { title, body } = req.body || {};
  const updates = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      throw createHttpError(400, 'Title must be a non-empty string');
    }
    updates.title = title.trim();
  }

  if (body !== undefined) {
    if (typeof body !== 'string' || !body.trim()) {
      throw createHttpError(400, 'Body must be a non-empty string');
    }
    updates.body = body.trim();
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError(400, 'Provide title or body to update');
  }

  const note = await Note.findOneAndUpdate(
    buildNoteFilter(req.params.id, req.user),
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  if (!note) {
    throw createHttpError(404, 'Note not found');
  }

  res.status(200).json({ data: note });
});

const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete(buildNoteFilter(req.params.id, req.user));

  if (!note) {
    throw createHttpError(404, 'Note not found');
  }

  res.status(200).json({ message: 'Note deleted successfully' });
});

module.exports = {
  createNote,
  listNotes,
  listAllNotes,
  getNote,
  updateNote,
  deleteNote,
};
