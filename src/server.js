require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const mongoUri = process.env.MONGO_URI || '';
  const hasRealMongoUri =
    mongoUri.trim() !== '' &&
    !mongoUri.includes('<username>') &&
    !mongoUri.includes('<cluster>');

  if (hasRealMongoUri) {
    await connectDB();
  } else {
    console.log(
      'MONGO_URI not configured yet — skipping MongoDB connection. Add a real connection string in backend/.env.'
    );
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
