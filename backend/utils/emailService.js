// Email notification utility
const nodemailer = require('nodemailer');

// Create transporter (configure with your email service)
const createTransporter = () => {
  // For development, use a test account or configure with real SMTP
  if (process.env.EMAIL_SERVICE && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return nodemailer.createTransporter({
      service: process.env.EMAIL_SERVICE, // e.g., 'gmail'
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  
  // Return null if not configured
  return null;
};

// Send email notification
const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  
  if (!transporter) {
    console.log('📧 Email not sent (not configured):', { to, subject });
    return { success: false, message: 'Email service not configured' };
  }
  
  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      text,
      html
    });
    
    console.log('✅ Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Notification templates
const emailTemplates = {
  projectCompleted: (clientName, projectName) => ({
    subject: `Project Completed: ${projectName}`,
    html: `
      <h2>Project Completion Notification</h2>
      <p>Dear ${clientName},</p>
      <p>We're pleased to inform you that your project <strong>${projectName}</strong> has been completed.</p>
      <p>Thank you for choosing our services!</p>
      <br>
      <p>Best regards,<br>Client Manager Team</p>
    `,
    text: `Dear ${clientName},\n\nWe're pleased to inform you that your project "${projectName}" has been completed.\n\nThank you for choosing our services!\n\nBest regards,\nClient Manager Team`
  }),
  
  paymentReceived: (clientName, projectName, amount) => ({
    subject: `Payment Received for ${projectName}`,
    html: `
      <h2>Payment Confirmation</h2>
      <p>Dear ${clientName},</p>
      <p>We have received your payment of <strong>${amount} DA</strong> for project <strong>${projectName}</strong>.</p>
      <p>Thank you for your payment!</p>
      <br>
      <p>Best regards,<br>Client Manager Team</p>
    `,
    text: `Dear ${clientName},\n\nWe have received your payment of ${amount} DA for project "${projectName}".\n\nThank you for your payment!\n\nBest regards,\nClient Manager Team`
  }),
  
  paymentReminder: (clientName, projectName, remainingBalance) => ({
    subject: `Payment Reminder: ${projectName}`,
    html: `
      <h2>Payment Reminder</h2>
      <p>Dear ${clientName},</p>
      <p>This is a friendly reminder that project <strong>${projectName}</strong> has a remaining balance of <strong>${remainingBalance} DA</strong>.</p>
      <p>Please arrange payment at your earliest convenience.</p>
      <br>
      <p>Best regards,<br>Client Manager Team</p>
    `,
    text: `Dear ${clientName},\n\nThis is a friendly reminder that project "${projectName}" has a remaining balance of ${remainingBalance} DA.\n\nPlease arrange payment at your earliest convenience.\n\nBest regards,\nClient Manager Team`
  })
};

module.exports = {
  sendEmail,
  emailTemplates
};
