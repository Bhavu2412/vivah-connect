# 🚀 Vivah Backend - Complete Setup Guide

## Table of Contents
1. [Quick Start](#quick-start)
2. [Environment Configuration](#environment-configuration)
3. [Database Setup](#database-setup)
4. [Special Keys & Credentials](#special-keys--credentials)
5. [Testing](#testing)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start

### 1. Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 2. Configure Environment
\`\`\`bash
cp .env.example .env
# Edit .env with your credentials
\`\`\`

### 3. Run Server
\`\`\`bash
# Development
npm run dev

# Production
npm start
\`\`\`

✅ Server running at http://localhost:5000

---

## Environment Configuration

### Essential Variables

#### 1. **Database**
\`\`\`env
MONGO_URI=mongodb://localhost:27017/vivah_matrimonial
\`\`\`

For MongoDB Atlas (Cloud):
\`\`\`env
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/vivah_matrimonial?retryWrites=true&w=majority
\`\`\`

#### 2. **JWT Secrets** (Generate strong keys)
\`\`\`bash
# Run this command to generate random keys
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex')); console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
\`\`\`

Result will look like:
\`\`\`env
JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
JWT_REFRESH_SECRET=z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6b5a
\`\`\`

\`\`\`env
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
\`\`\`

#### 3. **Email (Gmail SMTP)**

Step-by-step:
1. Go to https://myaccount.google.com/security
2. Enable 2-Factor Authentication
3. Go to https://myaccount.google.com/apppasswords
4. Generate app password
5. Add to .env:

\`\`\`env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_char_app_password
FROM_EMAIL=noreply@vivahmatrimonial.com
FROM_NAME=Vivah Matrimonial
\`\`\`

#### 4. **Razorpay (Payment Gateway)**

1. Sign up at https://dashboard.razorpay.com
2. Go to Settings → API Keys
3. Copy Test Keys (for development)
4. Add to .env:

\`\`\`env
RAZORPAY_KEY_ID=rzp_test_1234567890abcd
RAZORPAY_KEY_SECRET=your_secret_key_here_32_chars_min
\`\`\`

#### 5. **Frontend URL**
\`\`\`env
FRONTEND_URL=http://localhost:5173
\`\`\`

#### 6. **Admin Credentials**
\`\`\`env
ADMIN_EMAIL=admin@vivahmatrimonial.com
ADMIN_PASSWORD=ChangeThis123!@#
\`\`\`

---

## Database Setup

### Local MongoDB

#### Install MongoDB (if not installed)

**Windows:**
```bash
# Download from https://www.mongodb.com/try/download/community
# Run installer and follow steps
# MongoDB runs as service automatically
```

**Mac:**
```bash
brew install mongodb-community
brew services start mongodb-community
```

**Linux (Ubuntu):**
```bash
sudo apt-get install -y mongodb
sudo systemctl start mongodb
sudo systemctl enable mongodb
```

#### Verify Installation
```bash
mongosh
> show dbs
```

### MongoDB Atlas (Cloud)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create a project and cluster
4. Add IP address to whitelist: 0.0.0.0/0 (for development)
5. Create database user
6. Get connection string
7. Replace MONGO_URI in .env

---

## Special Keys & Credentials

### Required API Keys

| Service | Purpose | Get It From |
|---------|---------|------------|
| **JWT_SECRET** | Token encryption | Generated locally |
| **MONGO_URI** | Database connection | MongoDB or Atlas |
| **Gmail App Password** | Email sending | Google Account |
| **Razorpay Keys** | Payment processing | Razorpay Dashboard |
| **Google OAuth** | Social login | Google Cloud Console |
| **Bcrypt Salt** | Password hashing | Use 12 (default) |

### Generate All Keys at Once

```bash
#!/bin/bash
echo "Generating secure keys..."
echo ""
echo "# JWT Keys"
node -e "
const crypto = require('crypto');
console.log('JWT_SECRET=' + crypto.randomBytes(32).toString('hex'));
console.log('JWT_REFRESH_SECRET=' + crypto.randomBytes(32).toString('hex'));
console.log('SESSION_SECRET=' + crypto.randomBytes(32).toString('hex'));
"
echo ""
echo "# Encryption Key"
node -e "console.log('ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
echo ""
echo "Copy these to your .env file"
```

### Optional Advanced Keys

```env
# AWS S3 (Image storage)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=vivah-uploads
AWS_S3_REGION=ap-south-1

# OpenAI (AI features)
OPENAI_API_KEY=sk-your_key_here

# Sentry (Error tracking)
SENTRY_DSN=https://your_dsn@sentry.io/project_id

# SendGrid (Alternative email)
SENDGRID_API_KEY=SG.your_key

# Redis (Caching)
REDIS_URL=redis://localhost:6379
```

---

## Testing

### Health Check
```bash
curl http://localhost:5000/health
```

### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "password": "Test123456",
    "gender": "male",
    "dateOfBirth": "1990-01-01",
    "religion": "Hindu"
  }'
```

### Get User Profile (Protected)
```bash
# First get token from login endpoint, then:
curl http://localhost:5000/api/users/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Search Profiles
```bash
curl "http://localhost:5000/api/users/search?gender=female&city=Mumbai" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Send Interest
```bash
curl -X POST http://localhost:5000/api/users/interests/send \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "receiverId": "user_id_here",
    "message": "Hi, I am interested in your profile!"
  }'
```

---

## Troubleshooting

### MongoDB Connection Issues

**Error:** "MongooseConnectionError"

**Solutions:**
1. Check MongoDB is running: `mongo --version`
2. Start MongoDB:
   ```bash
   # Windows: MongoDB should auto-start
   # Mac: brew services start mongodb-community
   # Linux: sudo systemctl start mongodb
   ```
3. Check connection string format
4. For Atlas: Verify IP whitelist

### Email Not Sending

**Error:** "Invalid login"

**Solutions:**
1. Verify Gmail app password (not regular password)
2. Check 2FA is enabled on Google account
3. Try SMTP_PORT=587 (not 465)
4. Check FROM_EMAIL matches SMTP_USER

### JWT Token Errors

**Error:** "Invalid token"

**Solutions:**
1. Generate new JWT_SECRET
2. Clear browser localStorage (remove old tokens)
3. Request new token by logging in again
4. Check token format: "Bearer TOKEN_HERE"

### Razorpay Connection

**Error:** "Cannot connect to payment gateway"

**Solutions:**
1. Use TEST keys, not LIVE keys (for development)
2. Verify key format and length
3. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
4. Ensure API keys are from same Razorpay account

### Multer Upload Issues

**Error:** "Unexpected end of form"

**Solutions:**
1. Check MAX_FILE_SIZE (default 5MB)
2. Ensure uploads/ directory exists
3. Check file permissions
4. Verify Content-Type header is multipart/form-data

---

## Production Checklist

Before deploying to production:

- [ ] Generate new strong JWT keys
- [ ] Set NODE_ENV=production
- [ ] Use production database (MongoDB Atlas)
- [ ] Get production Razorpay keys
- [ ] Configure production Gmail account or SendGrid
- [ ] Set production FRONTEND_URL
- [ ] Enable HTTPS (SSL certificate)
- [ ] Setup error tracking (Sentry)
- [ ] Configure backups for database
- [ ] Setup monitoring and alerts
- [ ] Use environment variables (not hardcoded)
- [ ] Test all API endpoints
- [ ] Setup CI/CD pipeline

---

## Useful Commands

```bash
# Install dependencies
npm install

# Run development server with auto-reload
npm run dev

# Run production server
npm start

# Check Node version
node --version

# Check npm version
npm --version

# Clear npm cache if issues
npm cache clean --force

# List installed packages
npm list

# Update packages
npm update

# Check for security vulnerabilities
npm audit

# Generate new package-lock.json
npm install --package-lock-only
```

---

## Next Steps

1. ✅ Setup backend server
2. 📝 Create initial admin account
3. 🗄️ Setup database backups
4. 🔗 Connect with frontend
5. 📊 Setup monitoring
6. 🚀 Deploy to production

---

## Support

For issues or questions:
- Check README.md for API documentation
- Review .env.example for all available options
- Check MongoDB logs: /var/log/mongodb/mongod.log
- Check application logs: ./logs/app.log

---

**🎉 You're all set! Happy coding!**
