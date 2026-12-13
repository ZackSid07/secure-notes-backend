const express = require('express');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const {
  createNote,
  listNotes,
  listAllNotes,
  getNote,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');

const router = express.Router();
router.use(authenticate);

router.get('/', listNotes);
router.post('/', createNote);
router.get('/:id', getNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

const adminNoteRoutes = express.Router();
adminNoteRoutes.use(authenticate, authorize('admin'));
adminNoteRoutes.get('/', listAllNotes);

module.exports = {
  noteRoutes: router,
  adminNoteRoutes,
};
