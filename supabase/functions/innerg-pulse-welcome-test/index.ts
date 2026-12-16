// Staging function for the subscriber welcome email and the private Issue 01 link.
// Live innerg-pulse (v10) and pulse-send (v9) are not changed by this function.
// GET  ?t=<token>        check the signed link token; if valid and the subscriber is still confirmed, redirect to a fresh 10-minute signed storage URL
// POST (form, email)     "send me a new link": sends a fresh welcome email to a confirmed subscriber (while PULSE_WELCOME_ISSUE is not "on", only to the test inbox)
// POST (JSON, admin)     x-welcome-admin key: seed_pdf, send_test, make_link (test links, including already expired ones), status
import { createClient } from "npm:@supabase/supabase-js@2.112.4";
import { BUCKET, ISSUE_PATH, LINK_DAYS, SIGNED_SECONDS, linkUrl, makeLinkToken, page, readLinkToken, requestForm, sendWelcome } from "../_shared/welcome.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
// sha256 of the staging admin key, which is kept outside the repo
const ADMIN_SHA256 = "5b5ac19e216c85aeddfa812774b9f8c88c0ec1dd0d34a7b8a79396ea9993a7ee";
const TEST_INBOX = "innergintel@gmail.com";
const TEST_SUBJECT_ID = "test-innergintel";
const PDF_SOURCE = "https://raw.githubusercontent.com/innergclaw/innerg-pulse/2430f89/assets/issue-01/PULSE_Issue01_Jan2027.pdf";
const PDF_SHA256 = "c2a5a644482edcb909e667a8e25026f7c2ba51baa860c0847519c22496485897";

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const live = () => (Deno.env.get("PULSE_WELCOME_ISSUE") ?? "").trim().toLowerCase() === "on";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha256hex(data: Uint8Array | string) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEq(a: string, b: string) {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
const normalizeEmail = (v: unknown) => {
  const e = String(v ?? "").trim().toLowerCase();
  return e.length >= 6 && e.length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) ? e : "";
};

type Sub = { id: string; email: string; status: string; confirmed_at: string | null; unsubscribe_token: string | null };
async function confirmedById(id: string): Promise<Sub | null> {
  const { data } = await db.from("pulse_subscribers").select("id,email,status,confirmed_at,unsubscribe_token").eq("id", id).maybeSingle();
  return data && data.status === "active" && data.confirmed_at ? (data as Sub) : null;
}
async function confirmedByEmail(email: string): Promise<Sub | null> {
  const { data } = await db.from("pulse_subscribers").select("id,email,status,confirmed_at,unsubscribe_token").eq("email", email).maybeSingle();
  return data && data.status === "active" && data.confirmed_at ? (data as Sub) : null;
}

async function openLink(token: string) {
  const r = await readLinkToken(SERVICE_KEY, token);
  if (!r.ok && r.reason === "invalid") return page("This link is not valid", requestForm("Check that you opened the full link from your welcome email, or ask for a new one below."), 404);
  if (!r.ok) return page("This link has expired", requestForm("Your Issue 01 link works for " + LINK_DAYS + " days. Enter the email you subscribed with and we will send you a fresh one."), 410);
  const p = r.p;
  if (p.t === 1) {
    if (p.s !== TEST_SUBJECT_ID) return page("This link is not valid", requestForm("Ask for a new one below."), 404);
  } else {
    const sub = await confirmedById(p.s);
    if (!sub) return page("This link is no longer active", '<p style="font-size:17px;line-height:1.6;">This link belongs to a subscription that is no longer confirmed.</p>', 403);
  }
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(ISSUE_PATH, SIGNED_SECONDS);
  if (error || !data?.signedUrl) return page("The issue is not available right now", '<p style="font-size:17px;line-height:1.6;">Try again shortly.</p>', 503);
  return new Response(null, { status: 302, headers: { location: data.signedUrl, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

const GENERIC = "If that address belongs to a confirmed subscriber, a fresh link is on its way. Check your inbox in a few minutes.";

async function requestNewLink(req: Request) {
  const form = new URLSearchParams(await req.text());
  const email = normalizeEmail(form.get("email"));
  if (!email) return page("Check your email", requestForm("Enter the email you subscribed with."), 400);
  const pass = Deno.env.get("PULSE_GMAIL_APP_PASSWORD") ?? "";
  try {
    if (email === TEST_INBOX && !live()) {
      if (pass) await sendWelcome({ gmailPass: pass, secret: SERVICE_KEY, to: TEST_INBOX, subscriberId: TEST_SUBJECT_ID, unsubscribeToken: "test-preview", test: true });
    } else if (live()) {
      const sub = await confirmedByEmail(email);
      if (sub && pass) await sendWelcome({ gmailPass: pass, secret: SERVICE_KEY, to: sub.email, subscriberId: sub.id, unsubscribeToken: sub.unsubscribe_token ?? "" });
    }
  } catch { /* same generic answer either way */ }
  return page("Check your inbox", '<p style="font-size:17px;line-height:1.6;">' + GENERIC + "</p>");
}

async function admin(req: Request) {
  const given = req.headers.get("x-welcome-admin") ?? "";
  if (!given || !safeEq(await sha256hex(given), ADMIN_SHA256)) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");

  if (action === "status") {
    const { data: b } = await db.storage.getBucket(BUCKET);
    const { data: objs } = await db.storage.from(BUCKET).list("issue-01");
    return json({ bucket: b ? { id: b.id, public: b.public } : null, objects: (objs ?? []).map((o) => ({ name: o.name, size: o.metadata?.size, mimetype: o.metadata?.mimetype })), live: live(), gmail_secret_set: Boolean(Deno.env.get("PULSE_GMAIL_APP_PASSWORD")) });
  }

  if (action === "seed_pdf") {
    const res = await fetch(PDF_SOURCE);
    if (!res.ok) return json({ error: "source fetch failed", status: res.status }, 502);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const digest = await sha256hex(bytes);
    if (digest !== PDF_SHA256) return json({ error: "source hash mismatch", digest }, 409);
    const { error } = await db.storage.from(BUCKET).upload(ISSUE_PATH, bytes, { contentType: "application/pdf", upsert: true });
    if (error) return json({ error: "upload failed", detail: error.message }, 500);
    return json({ uploaded: ISSUE_PATH, bytes: bytes.length, sha256: digest });
  }

  if (action === "make_link") {
    // test links only; expired_seconds_ago makes an already expired link to test expiry
    const ago = Number(body?.expired_seconds_ago ?? 0);
    const e = ago > 0 ? Math.floor(Date.now() / 1000) - ago : Math.floor(Date.now() / 1000) + LINK_DAYS * 86400;
    const token = await makeLinkToken(SERVICE_KEY, { s: TEST_SUBJECT_ID, e, t: 1 });
    return json({ link: linkUrl(token), expires_at: new Date(e * 1000).toISOString() });
  }

  if (action === "send_test") {
    const to = normalizeEmail(body?.to);
    if (to !== TEST_INBOX) return json({ error: "test sends go to " + TEST_INBOX + " only" }, 400);
    const pass = Deno.env.get("PULSE_GMAIL_APP_PASSWORD") ?? "";
    if (!pass) return json({ error: "PULSE_GMAIL_APP_PASSWORD not set" }, 500);
    try {
      const r = await sendWelcome({ gmailPass: pass, secret: SERVICE_KEY, to, subscriberId: TEST_SUBJECT_ID, unsubscribeToken: "test-preview", test: true });
      return json({ to, sent: 1, message_id: r.messageId, subject: r.subject, link_expires_at: r.expiresAt });
    } catch (e) {
      return json({ to, sent: 0, error: String((e as Error).message).slice(0, 300) }, 502);
    }
  }
  return json({ error: "unknown action" }, 400);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const t = url.searchParams.get("t");
    if (t === null) return page("Your Issue 01 link", requestForm("Enter the email you subscribed with and we will send you a fresh link to the full Issue 01."));
    return openLink(t);
  }
  if (req.method === "POST") {
    const ct = (req.headers.get("content-type") ?? "").toLowerCase();
    if (ct.includes("application/x-www-form-urlencoded")) return requestNewLink(req);
    return admin(req);
  }
  return json({ error: "method not allowed" }, 405);
});
