import nodemailer from 'nodemailer';

let transporter = null;

// Initialize mailer transporter lazily
const getTransporter = async () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Development / evaluation fallback: transparent simulated transporter
    transporter = {
      sendMail: async (mailOptions) => {
        console.log(`[EMAIL DISPATCH] To: ${mailOptions.to} | Subject: "${mailOptions.subject}"`);
        return { messageId: `mock-${Date.now()}` };
      },
    };
  }

  return transporter;
};

/**
 * Send Upcoming Due Date Reminder Email
 */
export const sendDueReminderEmail = async ({ to, memberName, bookTitle, dueAt, daysRemaining }) => {
  const mailer = await getTransporter();
  const options = {
    from: '"BookNest Library System" <circulation@booknest.edu>',
    to,
    subject: `Courtesy Notice: "${bookTitle}" due in ${daysRemaining} day(s)`,
    text: `Hello ${memberName},\n\nThis is a courtesy reminder that your borrowed book "${bookTitle}" is due on ${new Date(dueAt).toLocaleDateString()}.\n\nYou may renew your loan online via your Member Dashboard or return it at the circulation desk to avoid late penalties (₹5/day).\n\nBest regards,\nBookNest Library Circulation Desk`,
  };

  return mailer.sendMail(options);
};

/**
 * Send Overdue Delinquency Notice Email
 */
export const sendOverdueNoticeEmail = async ({ to, memberName, bookTitle, dueAt, overdueDays, fineAmount }) => {
  const mailer = await getTransporter();
  const options = {
    from: '"BookNest Library System" <circulation@booknest.edu>',
    to,
    subject: `Overdue Notice: "${bookTitle}" is ${overdueDays} day(s) overdue`,
    text: `Dear ${memberName},\n\nOur circulation records indicate that "${bookTitle}" was due on ${new Date(dueAt).toLocaleDateString()} and is now ${overdueDays} day(s) overdue.\n\nAccrued Late Penalty: ₹${fineAmount}\n\nPlease visit the circulation desk immediately to return the physical copy and settle your account dues.\n\nBest regards,\nBookNest Library Circulation Desk`,
  };

  return mailer.sendMail(options);
};

/**
 * Send Reservation Hold Available Email
 */
export const sendHoldReadyEmail = async ({ to, memberName, bookTitle, expiresAt }) => {
  const mailer = await getTransporter();
  const options = {
    from: '"BookNest Library System" <circulation@booknest.edu>',
    to,
    subject: `Reserved Title Ready for Pickup: "${bookTitle}"`,
    text: `Hello ${memberName},\n\nGreat news! A physical copy of "${bookTitle}" has become available and is now held for you at the circulation desk.\n\nYour hold window will expire on ${new Date(expiresAt).toLocaleDateString()} at ${new Date(expiresAt).toLocaleTimeString()}.\n\nPlease present your member ID card at the desk to complete checkout.\n\nBest regards,\nBookNest Library Circulation Desk`,
  };

  return mailer.sendMail(options);
};
