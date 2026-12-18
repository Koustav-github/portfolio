import { NextResponse } from "next/server";
import { ENQUIRY_FIELDS, ENQUIRY_LIMITS as MAX } from "@/lib/enquiry";
import { EMAIL as SITE_EMAIL } from "@/lib/site";

/**
 * Emails a project enquiry through Resend.
 *
 * RESEND_API_KEY      required
 * CONTACT_TO_EMAIL    inbox that receives enquiries (defaults to the public address)
 * CONTACT_FROM_EMAIL  sender; Resend's test sender only delivers to the
 *                     Resend account's own address until a domain is verified
 */
const TO = process.env.CONTACT_TO_EMAIL || SITE_EMAIL;
const FROM = process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>";

const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

// Best effort: each server instance counts on its own, so this slows a
// repeat sender down but is not a hard limit.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  recent.forEach((times, key) => {
    if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
  });
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) return true;
  recent.set(ip, [...times, now]);
  return false;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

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

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return fail("Too many messages in a short time. Please try again later.", 429);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `Portfolio message: ${field} (${name})`,
        text: `Name: ${name}\nEmail: ${email}\nAbout: ${field}\n\n${message}\n`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("contact: Resend returned", res.status, await res.text());
      return fail("Your message couldn't be sent.", 502);
    }
  } catch (err) {
    console.error("contact: Resend request failed", err);
    return fail("Your message couldn't be sent.", 502);
  }

  return NextResponse.json({ ok: true });
}
