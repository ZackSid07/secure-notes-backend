const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const { noteRoutes, adminNoteRoutes } = require('./routes/noteRoutes');
const userRoutes = require('./routes/userRoutes');
const { postRoutes, userPostRoutes } = require('./routes/postRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/admin/notes', adminNoteRoutes);
app.use('/api/admin/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userPostRoutes);

// Global error handler (must be mounted after routes)
app.use(errorHandler);

module.exports = app;
