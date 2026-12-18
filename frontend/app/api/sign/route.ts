import { NextResponse } from "next/server";
import { emailOwner } from "@/lib/email";
import { GUEST_LIMITS as MAX } from "@/lib/guest";
import { rateLimiter } from "@/lib/rate-limit";

/**
 * Stores who signed with the guest pen (components/GuestPen.tsx) in Supabase,
 * in the table made by supabase/signed_beside_me.sql, then emails the site's
 * owner the name and the signature (see lib/email.ts).
 *
 * SUPABASE_URL          required
 * SUPABASE_SECRET_KEY   required, server only. The older
 *                       SUPABASE_SERVICE_ROLE_KEY works too.
 */
const tooMany = rateLimiter();

const LONGEST_SIDE = 800; // px, of the drawing however far apart its points are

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

  const name = typeof body.name === "string" ? body.name.replace(/[\s\p{Cc}\p{Cf}]+/gu, " ").trim() : "";
  if (!name || name.length > MAX.name) return fail("Please write your name.", 400);
  const svg = draw(body.strokes);
  if (!svg) return fail("That signature couldn't be read.", 400);

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("sign: SUPABASE_URL or SUPABASE_SECRET_KEY is not set");
    return fail("I can't save signatures right now.", 503);
  }
  if (tooMany(req)) return fail("That's a lot of signatures. Please try again later.", 429);

  try {
    const res = await fetch(new URL("/rest/v1/signed_beside_me", url), {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ name, drawing: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("sign: Supabase returned", res.status, await res.text());
      return fail("Your signature couldn't be saved.", 502);
    }
  } catch (err) {
    console.error("sign: Supabase request failed", err);
    return fail("Your signature couldn't be saved.", 502);
  }
  // it is saved by now, so a failed email is only logged
  if (process.env.RESEND_API_KEY) await tellOwner(name, svg);
  return NextResponse.json({ ok: true });
}

async function tellOwner(name: string, svg: string) {
  let attachments;
  try {
    // mail apps don't show SVGs, so the signature goes along as a PNG
    const { default: sharp } = await import("sharp");
    const png = await sharp(Buffer.from(svg), { limitInputPixels: LONGEST_SIDE ** 2 })
      .flatten({ background: "#0a0a0b" })
      .timeout({ seconds: 3 })
      .png()
      .toBuffer();
    attachments = [{ filename: "signature.png", content: png.toString("base64") }];
  } catch (err) {
    console.error("sign: the picture couldn't be made", err);
  }
  await emailOwner("sign", {
    subject: `${name} signed beside you`,
    text: `${name} just signed beside you on your portfolio.${attachments ? " Their signature is attached." : ""}\n`,
    attachments,
  });
}

/**
 * The ink as an SVG, stored as a data: address that opens when pasted into a
 * browser tab. It is built here from plain numbers, so nothing else a visitor
 * sends can end up in it. Each stroke is [x, y, x, y, …].
 */
function draw(strokes: unknown): string | null {
  if (!Array.isArray(strokes) || !strokes.length || strokes.length > MAX.strokes) return null;
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  let count = 0;
  let d = "";
  for (const s of strokes) {
    if (!Array.isArray(s) || s.length < 2 || s.length % 2) return null;
    count += s.length / 2;
    if (count > MAX.points) return null;
    let [px, py] = [0, 0];
    for (let i = 0; i < s.length; i += 2) {
      const [x, y] = [s[i], s[i + 1]];
      if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > 9999 || Math.abs(y) > 9999) return null;
      d += i ? `l${x - px} ${y - py}` : `M${x} ${y}`;
      [px, py] = [x, y];
      [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
    }
    if (s.length === 2) d += "h0"; // a dot
  }
  const [w, h] = [r - l + 40, b - t + 40];
  const scale = LONGEST_SIDE / Math.max(w, h);
  const size = `width="${Math.ceil(w * scale)}" height="${Math.ceil(h * scale)}"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${l - 20} ${t - 20} ${w} ${h}" style="background:#0a0a0b">` +
    `<path d="${d}" fill="none" stroke="#d5dae1" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
}
