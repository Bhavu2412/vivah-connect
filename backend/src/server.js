const dotenv = require('dotenv');
dotenv.config();

const app = require('./app');
const connectDB = require('./config/database');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Start server
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║       VIVAH MATRIMONIAL API SERVER       ║
║             🪷 Ready to Connect 🪷        ║
╚═══════════════════════════════════════════╝
  
  ✨ Server running on port ${PORT}
  📍 URL: http://localhost:${PORT}
  🔗 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}
  💾 Database: ${process.env.MONGO_URI}
  
  Type Ctrl+C to stop the server
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
