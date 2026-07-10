#!/bin/bash

# Vivah Backend - Quick Setup Script
# This script automates the backend setup process

echo "╔════════════════════════════════════════════════════════╗"
echo "║   VIVAH MATRIMONIAL BACKEND - QUICK SETUP SCRIPT      ║"
echo "║               🪷 Welcome! 🪷                          ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "📥 Download from: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo "✅ npm version: $(npm --version)"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created!"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your credentials:"
    echo "   1. MONGO_URI - MongoDB connection"
    echo "   2. JWT_SECRET - Generate: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    echo "   3. SMTP credentials for email"
    echo "   4. Razorpay keys for payments"
    echo ""
    read -p "Press Enter after updating .env file..."
fi

echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed!"
echo ""
echo "🎉 Setup complete!"
echo ""
echo "To start the server, run:"
echo "  npm run dev    (Development with auto-reload)"
echo "  npm start      (Production mode)"
echo ""
echo "📖 Documentation:"
echo "  - README.md - API documentation"
echo "  - SETUP.md - Detailed setup guide"
echo "  - BACKEND_STRUCTURE.md - File reference"
echo ""
echo "🚀 Ready to go!"
