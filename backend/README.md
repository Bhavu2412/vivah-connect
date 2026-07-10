# Vivah Matrimonial Backend API

A modern, production-ready Node.js/Express backend for the Vivah matrimonial platform with comprehensive features for user authentication, profile management, matching, messaging, and payments.

## 🚀 Features

- **User Authentication**: JWT-based authentication with OTP verification
- **Social Login**: Google and Facebook OAuth integration
- **Profile Management**: Complete profile creation and updating
- **Advanced Search**: Filter profiles by multiple criteria
- **Interest System**: Send, receive, and manage interests
- **Real-time Messaging**: Chat between matched users
- **Payment Integration**: Razorpay payment gateway for subscriptions
- **Subscription Plans**: Silver, Gold, and Platinum tiers
- **Security**: JWT tokens, password hashing, CORS protection
- **Email Notifications**: SMTP integration for transactional emails
- **Error Handling**: Comprehensive error handling middleware
- **Logging**: Morgan logging for API requests

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas cloud)
- npm or yarn
- Gmail account (for email notifications)
- Razorpay account (for payments)

## 📦 Installation

### 1. Clone and navigate to backend
\`\`\`bash
cd backend
\`\`\`

### 2. Install dependencies
\`\`\`bash
npm install
\`\`\`

### 3. Configure Environment Variables
Copy \`.env.example\` to \`.env\` and update with your credentials:
\`\`\`bash
cp .env.example .env
\`\`\`

### Key Environment Variables to Configure:
- \`MONGO_URI\`: MongoDB connection string
- \`JWT_SECRET\`: Strong random string for JWT signing
- \`JWT_REFRESH_SECRET\`: Strong random string for refresh tokens
- \`SMTP_USER\` & \`SMTP_PASS\`: Gmail credentials
- \`RAZORPAY_KEY_ID\` & \`RAZORPAY_KEY_SECRET\`: Razorpay credentials
- \`FRONTEND_URL\`: Your frontend URL (e.g., http://localhost:5173)

## 🔧 Setup Instructions

### Development Mode

\`\`\`bash
npm run dev
\`\`\`

Server will start on http://localhost:5000

### Production Mode

\`\`\`bash
npm start
\`\`\`

## 📂 Project Structure

\`\`\`
src/
├── app.js                 # Express app configuration
├── server.js              # Server entry point
├── config/
│   └── database.js        # MongoDB connection
├── controllers/           # Business logic
│   ├── auth.js           # Authentication
│   ├── profile.js        # Profile management
│   ├── interest.js       # Interest system
│   ├── message.js        # Messaging
│   └── payment.js        # Payment processing
├── models/               # MongoDB schemas
│   ├── User.js
│   ├── Message.js
│   ├── Interest.js
│   ├── Payment.js
│   ├── Notification.js
│   ├── AstroChat.js
│   └── ProfileView.js
├── routes/              # API routes
│   ├── auth.js
│   └── api.js
├── middleware/          # Custom middleware
│   ├── auth.js         # JWT verification
│   ├── error.js        # Error handling
│   └── upload.js       # File upload
└── utils/              # Utility functions
    ├── jwt.js
    ├── email.js
    └── response.js
\`\`\`

## 🔐 API Endpoints

### Authentication
- \`POST /api/auth/register\` - Register new user
- \`POST /api/auth/verify-otp\` - Verify OTP
- \`POST /api/auth/login\` - Login user
- \`POST /api/auth/social-login\` - Social login
- \`POST /api/auth/refresh-token\` - Refresh access token
- \`POST /api/auth/forgot-password\` - Request password reset
- \`POST /api/auth/reset-password/:token\` - Reset password

### Profile
- \`GET /api/users/me\` - Get profile
- \`PUT /api/users/update\` - Update profile
- \`POST /api/users/upload-photo\` - Upload profile photo
- \`GET /api/users/search\` - Search profiles
- \`GET /api/users/:id\` - Get profile by ID

### Interests
- \`POST /api/users/interests/send\` - Send interest
- \`GET /api/users/interests\` - Get received interests
- \`PUT /api/users/interests/respond\` - Respond to interest

### Messages
- \`GET /api/users/conversations\` - Get all conversations
- \`GET /api/users/conversations/:conversationId/messages\` - Get messages
- \`POST /api/users/messages/send\` - Send message
- \`DELETE /api/users/messages/:messageId\` - Delete message

### Payments
- \`POST /api/users/payments/create-order\` - Create payment order
- \`POST /api/users/payments/verify\` - Verify payment
- \`GET /api/users/subscription-status\` - Get subscription status

## 🔐 Special Keys & Credentials

### JWT Keys
Generate strong keys for production:
\`\`\`bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
\`\`\`

### MongoDB
- **Local**: mongodb://localhost:27017/vivah_matrimonial
- **Atlas**: mongodb+srv://username:password@cluster.mongodb.net/vivah_matrimonial

### Gmail SMTP
1. Enable 2-factor authentication
2. Generate app-specific password
3. Use as \`SMTP_PASS\`

### Razorpay
1. Sign up at razorpay.com
2. Get API keys from dashboard
3. Add to \`.env\`

### Google OAuth
1. Go to Google Cloud Console
2. Create OAuth 2.0 credentials
3. Add localhost callback: http://localhost:5000/api/auth/google/callback

## 🧪 Testing API

### Using cURL
\`\`\`bash
# Register
curl -X POST http://localhost:5000/api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "password": "password123",
    "gender": "male",
    "dateOfBirth": "1990-01-01",
    "religion": "Hindu"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
\`\`\`

### Using Postman
Import the API collection and test all endpoints with authentication.

## 🚀 Deployment

### Heroku
\`\`\`bash
heroku create vivah-backend
heroku config:set NODE_ENV=production
git push heroku main
\`\`\`

### DigitalOcean / AWS
1. Create server/instance
2. Install Node.js and MongoDB
3. Clone repository
4. Set environment variables
5. Run \`npm start\`

## 📊 Database Setup

### Create Indexes
Run these MongoDB commands for optimal performance:
\`\`\`javascript
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ religion: 1, gender: 1, city: 1, isActive: 1 })
db.interests.createIndex({ sender: 1, receiver: 1 }, { unique: true })
db.messages.createIndex({ conversation: 1, createdAt: -1 })
\`\`\`

## 🐛 Troubleshooting

### MongoDB Connection Failed
- Ensure MongoDB is running: \`mongod\`
- Check MONGO_URI in .env
- Verify network access for Atlas

### Email Not Sending
- Enable "Less secure app access" for Gmail
- Use app-specific password, not Gmail password
- Check SMTP credentials

### Payment Integration
- Use test Razorpay keys for development
- Check API key format in .env
- Ensure frontend callback is configured

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [JWT Guide](https://jwt.io/)
- [Razorpay Integration](https://razorpay.com/docs/)

## 📝 License

This project is licensed under the MIT License.

## 🤝 Support

For issues or questions, contact: support@vivahmatrimonial.com

## 🎉 Contributing

Contributions are welcome! Please follow the code style and commit message conventions.

---

