const express = require('express');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  groupUsersByInterests,
} = require('../controllers/userController');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/', listUsers);
router.post('/', createUser);
router.get('/by-interests', groupUsersByInterests);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
