# 📦 Backend Structure - Complete File Reference

## Project Overview
- **Framework**: Express.js 4.18
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) + OTP
- **Payment**: Razorpay integration
- **Email**: SMTP (Gmail compatible)
- **File Upload**: Multer middleware

---

## 📂 Directory Structure

### Root Level Files
```
backend/
├── .env                    # Environment variables (DO NOT COMMIT)
├── .env.example            # Template for environment variables
├── .gitignore              # Git ignore rules
├── package.json            # Dependencies and scripts
├── package-lock.json       # Dependency lock file
├── README.md               # API documentation
├── SETUP.md                # Setup and deployment guide
└── src/                    # Source code
```

### src/app.js
- Express application setup
- Middleware configuration (CORS, helmet, body-parser)
- Routes mounting
- Error handling setup

### src/server.js
- Server entry point
- Loads environment variables
- Connects to MongoDB
- Starts Express server
- Graceful shutdown handling

### src/config/
```
config/
└── database.js             # MongoDB connection setup
```

### src/middleware/
```
middleware/
├── auth.js                 # JWT verification & role-based access
├── error.js                # Global error handler
└── upload.js               # Multer file upload configuration
```

**Features:**
- `protect`: Verify JWT and attach user to request
- `adminOnly`: Check if user is admin
- `premiumOnly`: Check if user has active premium
- `platinumOnly`: Check if user has platinum plan
- Error handler catches all async errors
- Upload middleware limits file size to 5MB

### src/models/
```
models/
├── User.js                 # User schema with virtuals
├── Message.js              # Conversation & Message schemas
├── Interest.js             # Interest schema
├── Payment.js              # Payment schema
├── AstroChat.js            # Astrology chat sessions
├── Notification.js         # User notifications
└── ProfileView.js          # Profile view tracking
```

**Database Indexes:**
- User: email (unique), gender+religion+city+isActive
- Interest: sender+receiver (unique), receiver+status
- Message: conversation+createdAt
- ProfileView: viewed+viewedAt, viewer+viewed

### src/controllers/
```
controllers/
├── auth.js                 # Authentication logic
├── profile.js              # User profile management
├── interest.js             # Interest system
├── message.js              # Messaging system
├── payment.js              # Payment processing
├── notification.js         # Notification handling
└── admin.js                # Admin operations
```

#### auth.js Methods:
- `register()`: OTP-based user registration
- `verifyOTP()`: Verify OTP and activate account
- `login()`: Email/password login
- `socialLogin()`: Google/Facebook authentication
- `refreshToken()`: Issue new access token
- `forgotPassword()`: Send password reset email
- `resetPassword()`: Update password with reset token
- `logout()`: Clear refresh token

#### profile.js Methods:
- `getProfile()`: Get own profile
- `updateProfile()`: Update profile information
- `uploadProfilePhoto()`: Upload profile image
- `searchProfiles()`: Search with filters
- `getProfileById()`: Get profile by ID with view tracking

#### interest.js Methods:
- `sendInterest()`: Send interest to profile
- `getInterests()`: Get received interests
- `respondToInterest()`: Accept/Decline interest

#### message.js Methods:
- `getConversations()`: Get all chat conversations
- `getMessages()`: Get messages from conversation
- `sendMessage()`: Send new message
- `deleteMessage()`: Delete message

#### payment.js Methods:
- `createOrder()`: Create Razorpay order
- `verifyPayment()`: Verify payment and activate subscription
- `getSubscriptionStatus()`: Get user's plan details

#### notification.js Methods:
- `getNotifications()`: Get paginated notifications
- `markAsRead()`: Mark single notification read
- `markAllAsRead()`: Mark all as read
- `deleteNotification()`: Delete notification
- `getUnreadCount()`: Get unread count

#### admin.js Methods:
- `getDashboardStats()`: Dashboard statistics
- `getSuspendedUsers()`: List suspended accounts
- `suspendUser()`: Suspend user account
- `unsuspendUser()`: Restore user account
- `getAllPayments()`: View all transactions

### src/routes/
```
routes/
├── auth.js                 # Authentication endpoints
├── api.js                  # User & protected endpoints
└── admin.js                # Admin endpoints
```

#### /api/auth Routes (Public):
- `POST /register` - Register new user
- `POST /verify-otp` - Verify OTP
- `POST /login` - Login
- `POST /social-login` - OAuth login
- `POST /refresh-token` - Get new access token
- `POST /forgot-password` - Request password reset
- `POST /reset-password/:token` - Reset password

#### /api/users Routes (Protected):
- `GET /me` - Get profile
- `PUT /update` - Update profile
- `POST /upload-photo` - Upload photo
- `GET /search` - Search profiles
- `GET /:id` - Get profile by ID
- `POST /interests/send` - Send interest
- `GET /interests` - Get interests
- `PUT /interests/respond` - Respond to interest
- `GET /conversations` - Get chats
- `GET /conversations/:id/messages` - Get messages
- `POST /messages/send` - Send message
- `DELETE /messages/:id` - Delete message
- `POST /payments/create-order` - Create payment
- `POST /payments/verify` - Verify payment
- `GET /subscription-status` - Check subscription
- `GET /notifications` - Get notifications
- `GET /notifications/unread-count` - Unread count
- `PUT /notifications/:id/read` - Mark read
- `PUT /notifications/mark-all-read` - Mark all read
- `DELETE /notifications/:id` - Delete notification

#### /api/admin Routes (Protected + Admin Only):
- `GET /dashboard` - Dashboard stats
- `GET /suspended-users` - Suspended accounts
- `PUT /users/:id/suspend` - Suspend user
- `PUT /users/:id/unsuspend` - Unsuspend user
- `GET /payments` - All payments

### src/utils/
```
utils/
├── jwt.js                  # JWT generation and verification
├── email.js                # Email sending and templates
└── response.js             # Standardized API responses
```

#### jwt.js Functions:
- `generateAccessToken()`: Create JWT (15m expiry)
- `generateRefreshToken()`: Create refresh JWT (7d expiry)
- `verifyAccessToken()`: Verify and decode JWT
- `verifyRefreshToken()`: Verify refresh token

#### email.js Functions:
- `sendEmail()`: Send SMTP email
- Email Templates:
  - `otpVerification()`: OTP email
  - `welcomeEmail()`: Welcome message
  - `passwordReset()`: Reset link
  - `interestReceived()`: Interest notification

#### response.js Functions:
- `successResponse()`: Format success response
- `errorResponse()`: Format error response

---

## 🔐 Environment Variables Explained

### Core Settings
- `NODE_ENV`: development/production
- `PORT`: Server port (default: 5000)
- `FRONTEND_URL`: React app URL for CORS

### Database
- `MONGO_URI`: MongoDB connection string

### JWT Configuration
- `JWT_SECRET`: Sign access tokens (generate via crypto)
- `JWT_REFRESH_SECRET`: Sign refresh tokens
- `JWT_EXPIRE`: Access token lifetime (15m recommended)
- `JWT_REFRESH_EXPIRE`: Refresh token lifetime (7d recommended)

### Bcrypt
- `BCRYPT_SALT_ROUNDS`: Password hashing rounds (12 default)

### Email (Gmail)
- `SMTP_HOST`: smtp.gmail.com
- `SMTP_PORT`: 587
- `SMTP_USER`: Gmail address
- `SMTP_PASS`: App-specific 16-char password
- `FROM_EMAIL`: Sender email
- `FROM_NAME`: Sender name

### Razorpay (Payment)
- `RAZORPAY_KEY_ID`: Public key
- `RAZORPAY_KEY_SECRET`: Secret key

### Optional Services
- `AWS_*`: S3 image storage
- `GOOGLE_*`: OAuth configuration
- `FACEBOOK_*`: Facebook OAuth
- `OPENAI_*`: AI features
- `SENDGRID_*`: Email alternative

---

## 📊 Database Schema Overview

### User Schema
- Basic: fullName, email, phone, password, gender, dateOfBirth
- Location: city, state, country, pincode
- Professional: education, profession, company, annualIncome
- Physical: height, weight, complexion, bodyType
- Lifestyle: diet, smoking, drinking
- Account: role, isVerified, isActive, isSuspended
- Subscription: plan, dates, contactsRemaining
- Relations: shortlisted[], blockedUsers[], refreshTokens[]

### Message Schema
- conversation (reference)
- sender (reference)
- text (max 1000 chars)
- isRead, readAt
- timestamps: createdAt, updatedAt

### Interest Schema
- sender, receiver (references)
- status: pending|accepted|declined
- message (max 200 chars)
- respondedAt

### Payment Schema
- user (reference)
- plan: silver|gold|platinum
- amount, currency
- razorpayOrderId, razorpayPaymentId, razorpaySignature
- status: created|paid|failed|refunded
- paidAt

### Notification Schema
- user (reference)
- type: interest_received|message_received|etc
- title, body, data
- isRead, readAt

---

## 🔍 File Upload Configuration

**Multer Middleware:**
- Storage: `./uploads/` directory
- Max Size: 5MB
- Allowed Types: image/jpeg, image/png, image/gif, application/pdf
- Filename: `fieldname-timestamp-random.ext`

---

## 🚀 How to Start

```bash
# 1. Install dependencies
npm install

# 2. Configure .env
cp .env.example .env
# Edit .env with your credentials

# 3. Start MongoDB
mongod  # or MongoDB service

# 4. Run server
npm run dev

# 5. Test health endpoint
curl http://localhost:5000/health
```

---

## ✅ All Corrections Made

### Folder Structure
- ✅ Created `/src` directory with proper structure
- ✅ Organized files into: config, controllers, models, routes, middleware, utils
- ✅ Moved/created all source files in src/

### Files Created
- ✅ src/app.js - Express app configuration
- ✅ src/server.js - Server entry point
- ✅ src/config/database.js - MongoDB connection
- ✅ All controllers: auth, profile, interest, message, payment, notification, admin
- ✅ All models: User, Message, Interest, Payment, AstroChat, Notification, ProfileView
- ✅ All routes: auth, api, admin
- ✅ All middleware: auth, error, upload
- ✅ All utils: jwt, email, response

### Configuration
- ✅ .env file with 100+ configuration keys
- ✅ .env.example for reference
- ✅ .gitignore for security
- ✅ package.json with correct entry point

### Documentation
- ✅ README.md - API documentation
- ✅ SETUP.md - Setup and deployment guide

---

## 🎯 Next Steps

1. **Configure .env** with your credentials
2. **Start MongoDB**: `mongod`
3. **Start server**: `npm run dev`
4. **Test API**: Use Postman or cURL
5. **Connect frontend**: Update FRONTEND_URL in .env
6. **Deploy**: Follow deployment section in SETUP.md

---

## 📞 Support Resources

- API Docs: [README.md](README.md)
- Setup Guide: [SETUP.md](SETUP.md)
- Environment: [.env.example](.env.example)

**Backend is now production-ready! 🎉**
