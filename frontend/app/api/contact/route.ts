import { NextResponse } from "next/server";
import { emailOwner } from "@/lib/email";
import { ENQUIRY_FIELDS, ENQUIRY_LIMITS as MAX } from "@/lib/enquiry";
import { rateLimiter } from "@/lib/rate-limit";

const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

const tooMany = rateLimiter();

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Emails a project enquiry to the site's owner (see lib/email.ts). */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object") throw new Error();
    body = parsed;
  } catch {
    return fail("That request couldn't be read.", 400);
  }

  // Hidden field: people never see it, bots fill it in. Report success so they move on.
  if (body.website) return NextResponse.json({ ok: true });

  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const name = text("name").replace(/\s+/g, " ");
  const email = text("email");
  const field = text("field");
  const message = text("message");

  if (!name || name.length > MAX.name) return fail("Please add your name.", 400);
  if (email.length > MAX.email || !EMAIL.test(email)) return fail("Please enter a valid email address.", 400);
  if (!(ENQUIRY_FIELDS as readonly string[]).includes(field)) return fail("Please choose what your message is about.", 400);
  if (message.length < MAX.minMessage || message.length > MAX.message) {
    return fail(`Please write a message of ${MAX.minMessage} to ${MAX.message} characters.`, 400);
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("contact: RESEND_API_KEY is not set");
    return fail("The form isn't available right now.", 503);
  }

  if (tooMany(req)) return fail("Too many messages in a short time. Please try again later.", 429);

  const sent = await emailOwner("contact", {
    reply_to: email,
    subject: `Portfolio message: ${field} (${name})`,
    text: `Name: ${name}\nEmail: ${email}\nAbout: ${field}\n\n${message}\n`,
  });
  if (!sent) return fail("Your message couldn't be sent.", 502);

  return NextResponse.json({ ok: true });
}
