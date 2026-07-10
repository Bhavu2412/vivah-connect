const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const sendEmail = async ({ to, subject, html }) => {
  const mailOptions = {
    from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
    to, subject, html,
  };
  return await transporter.sendMail(mailOptions);
};

const emailTemplates = {
  otpVerification: (otp) => `
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #eee;border-radius:10px">
      <h2 style="color:#C0737A">Vivah Matrimonial 🪷</h2>
      <p>Your OTP for verification is:</p>
      <h1 style="color:#C0737A;font-size:40px;letter-spacing:10px">${otp}</h1>
      <p>This OTP is valid for <strong>10 minutes</strong>.</p>
      <p style="color:#999;font-size:12px">If you didn't request this, please ignore this email.</p>
    </div>`,

  welcomeEmail: (name) => `
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #eee;border-radius:10px">
      <h2 style="color:#C0737A">Welcome to Vivah, ${name}! 🪷</h2>
      <p>Your account has been created successfully. Start your journey to find your perfect match.</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="background:#C0737A;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:15px">Go to Dashboard</a>
    </div>`,

  passwordReset: (resetUrl) => `
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #eee;border-radius:10px">
      <h2 style="color:#C0737A">Password Reset Request 🔐</h2>
      <p>Click the button below to reset your password. Link expires in 1 hour.</p>
      <a href="${resetUrl}" style="background:#C0737A;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:15px">Reset Password</a>
      <p style="color:#999;font-size:12px;margin-top:20px">If you didn't request this, ignore this email.</p>
    </div>`,

  interestReceived: (senderName) => `
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #eee;border-radius:10px">
      <h2 style="color:#C0737A">You have a new Interest! 💌</h2>
      <p><strong>${senderName}</strong> has shown interest in your profile on Vivah.</p>
      <a href="${process.env.FRONTEND_URL}/interests" style="background:#C0737A;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:15px">View Interest</a>
    </div>`,
};

module.exports = { sendEmail, emailTemplates };
