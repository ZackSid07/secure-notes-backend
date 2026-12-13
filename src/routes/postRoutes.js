const express = require('express');
const { authenticate } = require('../middleware/auth');
const { createPost, getUserPosts } = require('../controllers/postController');

const postRoutes = express.Router();
postRoutes.use(authenticate);
postRoutes.post('/', createPost);

const userPostRoutes = express.Router();
userPostRoutes.use(authenticate);
userPostRoutes.get('/:id/posts', getUserPosts);

module.exports = {
  postRoutes,
  userPostRoutes,
};
