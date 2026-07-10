const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const errorHandler = require('./middleware/error');

const authRoutes = require('./routes/user/auth');
const userRoutes = require('./routes/user/user');
const messageRoutes = require('./routes/message');
const paymentRoutes = require('./routes/payment');
const notificationRoutes = require('./routes/notification');
const adminRoutes = require('./routes/admin');
const interestRoutes = require('./routes/intrest&match');

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(morgan('combined'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/interests', interestRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ message: 'API is running' });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;
