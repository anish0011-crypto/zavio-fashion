import dotenv from './dotenv';
require('dotenv').config();
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureSeeded } from './data/seed.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const dbInfo = await connectDB();
    await ensureSeeded();
    app.listen(PORT, () => {
      console.log(`Zavio Fashion API running on http://localhost:${PORT} (DB: ${dbInfo.mode})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
