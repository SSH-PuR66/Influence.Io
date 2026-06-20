import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
  port: parseInt(process.env.SMTP_PORT || '587'),
  auth: {
    user: process.env.SMTP_USER || 'apikey',
    pass: process.env.SMTP_PASSWORD || '',
  },
});

const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@influence.io';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

export const sendVerificationEmail = async (email: string, token: string) => {
  const verificationUrl = `${CLIENT_URL}/verify-email?token=${token}`;

  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: 'Verify your email - Influence.io',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #0ea5e9;">Welcome to Influence.io!</h1>
        <p>Thank you for signing up. Please verify your email address to get started.</p>
        <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Verify Email</a>
        <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">If you didn't create an account, please ignore this email.</p>
        <p style="color: #9ca3af; font-size: 12px;">Influence.io - The Creator Command Center</p>
      </div>
    `,
  });
};

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resetUrl = `${CLIENT_URL}/reset-password?token=${token}`;

  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: 'Reset your password - Influence.io',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #0ea5e9;">Password Reset</h1>
        <p>You requested a password reset. Click the button below to set a new password.</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Reset Password</a>
        <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">This link expires in 1 hour. If you didn't request this, please ignore this email.</p>
        <p style="color: #9ca3af; font-size: 12px;">Influence.io - The Creator Command Center</p>
      </div>
    `,
  });
};

export const sendWelcomeEmail = async (email: string, name: string) => {
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: 'Welcome to Influence.io - Let\'s grow your audience!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #0ea5e9;">Hey ${name}! Welcome aboard.</h1>
        <p>You're now part of the most powerful creator toolkit on the internet.</p>
        <h2>Here's what you can do:</h2>
        <ul>
          <li style="margin-bottom: 10px;">Generate viral threads with AI</li>
          <li style="margin-bottom: 10px;">Track your engagement analytics</li>
          <li style="margin-bottom: 10px;">Schedule posts for maximum reach</li>
          <li style="margin-bottom: 10px;">Manage subscriptions and billing</li>
        </ul>
        <a href="${CLIENT_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Go to Dashboard</a>
        <p style="color: #9ca3af; font-size: 12px; margin-top: 30px;">Influence.io - The Creator Command Center</p>
      </div>
    `,
  });
};

export const sendSubscriptionConfirmation = async (email: string, planName: string, amount: number) => {
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: `Your ${planName} subscription is active!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #0ea5e9;">You're now on ${planName}!</h1>
        <p>Thanks for upgrading. Here are the details:</p>
        <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Plan:</strong> ${planName}</p>
          <p><strong>Amount:</strong> $${(amount / 100).toFixed(2)}/month</p>
          <p><strong>Status:</strong> Active</p>
        </div>
        <p>You now have access to all ${planName} features. Start by trying the AI Thread Generator!</p>
        <a href="${CLIENT_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Go to Dashboard</a>
        <p style="color: #9ca3af; font-size: 12px; margin-top: 30px;">Influence.io - The Creator Command Center</p>
      </div>
    `,
  });
};

export const sendPostPublishedNotification = async (email: string, postTitle: string) => {
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: `Your post "${postTitle}" has been published!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #0ea5e9;">Post Published!</h1>
        <p>Your scheduled post <strong>"${postTitle}"</strong> has been published successfully.</p>
        <a href="${CLIENT_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">View Analytics</a>
        <p style="color: #9ca3af; font-size: 12px; margin-top: 30px;">Influence.io - The Creator Command Center</p>
      </div>
    `,
  });
};
