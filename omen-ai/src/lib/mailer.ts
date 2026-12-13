import "server-only";
import nodemailer from "nodemailer";

export const mailConfigured = () => Boolean(process.env.SMTP_HOST);

export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[omen] SMTP not configured; email to ${to} not sent (${subject}).`);
    } else {
      console.log(`\n[omen:mail] (SMTP not configured — dev console delivery)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
    }
    return false;
  }
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: process.env.SMTP_FROM || "OMEN AI <no-reply@localhost>", to, subject, text });
  return true;
}
