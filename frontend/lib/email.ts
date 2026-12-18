import { EMAIL } from "@/lib/site";

/**
 * Emails the site's owner through Resend.
 *
 * RESEND_API_KEY      required
 * CONTACT_TO_EMAIL    inbox that receives the mail (defaults to the public address)
 * CONTACT_FROM_EMAIL  sender; Resend's test sender only delivers to the
 *                     Resend account's own address until a domain is verified
 */
const TO = process.env.CONTACT_TO_EMAIL || EMAIL;
const FROM = process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>";

type Mail = {
  subject: string;
  text: string;
  reply_to?: string;
  /** content is base64 */
  attachments?: { filename: string; content: string }[];
};

/** Says whether Resend took the mail. `from` names the caller in the logs. */
export async function emailOwner(from: string, mail: Mail): Promise<boolean> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: FROM, to: [TO], ...mail }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return true;
    console.error(`${from}: Resend returned`, res.status, await res.text());
  } catch (err) {
    console.error(`${from}: Resend request failed`, err);
  }
  return false;
}
