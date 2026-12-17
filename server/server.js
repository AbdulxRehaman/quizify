import http from 'http';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/db.js';
import { initLiveQuizEngine } from './socket/liveQuizEngine.js';
import { seedInitialData } from './utils/seedData.js';

// Load Environment Variables
dotenv.config();

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST']
  }
});

initLiveQuizEngine(io);

// Connect to MongoDB & Start HTTP + Socket.IO Server
connectDB()
  .then(async () => {
    await seedInitialData();
    httpServer.listen(PORT, () => {
      console.log(
        `Quizify Server (HTTP + Socket.IO) running in ${
          process.env.NODE_ENV || 'development'
        } mode on port ${PORT}`
      );
    });
  })
  .catch((err) => {
    console.error(`Database connection failed: ${err.message}`);
    process.exit(1);
  });
