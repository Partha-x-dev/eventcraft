import nodemailer from 'nodemailer';

export interface ConfirmationEmailInput {
  to: string;
  participantName: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  ticketCategoryName: string;
  registrationCode: string;
}

export async function sendRegistrationConfirmationEmail(
  input: ConfirmationEmailInput
): Promise<'smtp' | 'sandbox-log'> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user || 'no-reply@eventcraft.local';

  const subject = `Registration Confirmed: ${input.eventName} (${input.registrationCode})`;
  const textBody = [
    `Hello ${input.participantName || 'Participant'},`,
    '',
    `Your free registration for ${input.eventName} is confirmed.`,
    `Registration ID: ${input.registrationCode}`,
    `Ticket Category: ${input.ticketCategoryName}`,
    `Date & Time: ${input.eventDate} (${input.eventTime})`,
    `Location: ${input.venue}`,
    '',
    'Please keep your Registration ID handy at check-in.',
  ].join('\n');

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      await transporter.sendMail({
        from,
        to: input.to,
        subject,
        text: textBody,
      });
      return 'smtp';
    } catch (err) {
      console.warn('[email] SMTP send failed, falling back to sandbox log:', err);
    }
  }

  console.info(
    `[email-sandbox] Confirmation email queued for ${input.to} | Code: ${input.registrationCode} | Event: ${input.eventName}`
  );
  return 'sandbox-log';
}
