// Email sending setup using Gmail
require("dotenv").config();
const nodemailer = require("nodemailer");


const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/*
 * Generic sender used by every template. It never throws: callers get
 * { success, error } and decide what a failed delivery means for them
 * (e.g. a store application is still saved when the admin email bounces).
 */
// Sends any email; on failure returns success: false instead of throwing
const sendMail = async ({ to, subject, html, text, replyTo }) => {
  if (!to || (Array.isArray(to) && to.length === 0)) {
    return { success: false, error: new Error("No recipient") };
  }
  try {
    const info = await transporter.sendMail({
      from: `"FastStore" <${process.env.EMAIL_USER}>`,
      replyTo: replyTo || process.env.EMAIL_USER,
      to,
      subject,
      html,
      text,
    });
    console.log("✅ Email sent:", to, info.messageId);
    return { success: true, info };
  } catch (error) {
    console.error("❌ Failed sending email:", to, error.message);
    return { success: false, error };
  }
};

// Sends an email with a link button (e.g. the password reset link)
const sendEmailWithLink = async (to, subject, linkText, linkUrl) => {
  const html = `
        <h2>${subject}</h2>
        <p>Click the button below to continue</p>
        <a href="${linkUrl}" style="display:inline-block;padding:10px 20px;color:#fff;background:blue;text-decoration:none;border-radius:5px;">
          ${linkText}
        </a>
        <p>If the button doesn't work, copy this link:</p>
        <p>${linkUrl}</p>
      `;
  return sendMail({ to, subject, html });
};

module.exports = {
  transporter,
  sendMail,
  sendEmailWithLink
};
