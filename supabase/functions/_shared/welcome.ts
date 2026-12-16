// Welcome email for confirmed PULSE subscribers: a private, expiring link to the full Issue 01.
// Shared by the staging function innerg-pulse-welcome-test and (later, behind PULSE_WELCOME_ISSUE=on) by innerg-pulse.
// No secrets live here. Link tokens are HMAC-signed with a key derived from the service role key inside the function.
import nodemailer from "npm:nodemailer@6.9.16";

export const FROM = "INNERG PULSE <innergintel@gmail.com>";
export const REPLY_TO = "innergintel@gmail.com";
export const BUCKET = "pulse-issues";
export const ISSUE_PATH = "issue-01/PULSE_Issue01_Jan2027.pdf";
export const LINK_BASE = "https://zkyhhoxcrjkhywblzehr.supabase.co/functions/v1/innerg-pulse-welcome-test";
export const LINK_DAYS = 7;
export const SIGNED_SECONDS = 600; // fresh storage URL issued on each click, valid 10 minutes
export const SUBJECT = "Welcome, Family ~ your full PULSE Issue 01";
const SITE = "https://pulse.innergintel.study";
const SEAL = SITE + "/assets/seal-80.png";
const UNSUB = SITE + "/unsubscribe/?token=";
const ONECLICK = "https://zkyhhoxcrjkhywblzehr.supabase.co/functions/v1/pulse-unsubscribe?token=";
const enc = new TextEncoder();

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmacKey(secret: string) {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  // purpose-specific derived key, so link tokens never use the service key directly
  const derived = await crypto.subtle.sign("HMAC", base, enc.encode("pulse-issue-link-v1"));
  return crypto.subtle.importKey("raw", derived, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export type LinkPayload = { s: string; e: number; t?: 1 };

export async function makeLinkToken(secret: string, p: LinkPayload): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(p)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  return body + "." + b64url(sig);
}

export async function readLinkToken(secret: string, token: string, now = Date.now()): Promise<{ ok: true; p: LinkPayload } | { ok: false; reason: "invalid" | "expired"; p?: LinkPayload }> {
  const m = /^([A-Za-z0-9_-]{8,200})\.([A-Za-z0-9_-]{43})$/.exec(token || "");
  if (!m) return { ok: false, reason: "invalid" };
  let valid = false;
  try { valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64url(m[2]), enc.encode(m[1])); } catch { valid = false; }
  if (!valid) return { ok: false, reason: "invalid" };
  let p: LinkPayload;
  try { p = JSON.parse(new TextDecoder().decode(unb64url(m[1]))); } catch { return { ok: false, reason: "invalid" }; }
  if (!p || typeof p.s !== "string" || typeof p.e !== "number") return { ok: false, reason: "invalid" };
  if (p.e * 1000 <= now) return { ok: false, reason: "expired", p };
  return { ok: true, p };
}

export function linkUrl(token: string) { return LINK_BASE + "?t=" + encodeURIComponent(token); }

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function welcomeEmail(link: string, unsubscribeToken: string) {
  const unsub = UNSUB + encodeURIComponent(unsubscribeToken) + "&list=all";
  const sans = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const serif = "'Source Serif 4',Georgia,'Times New Roman',serif";
  const display = "Anton,Impact,'Arial Narrow',Haettenschweiler,'Arial Black',sans-serif";
  const INK = "#1B1715", SIGNAL = "#FDF904", CREAM = "#E8DBB0", PAPER = "#F3EBDD", MUTED = "#A39882", PANEL = "#26201B", RULE = "#4A4237";
  const COVER = SITE + "/assets/issue-01/cover-issue01-700.jpg";
  // dark background that Gmail dark mode leaves alone: solid colour plus the same colour as a background image
  const bg = (c: string) => 'bgcolor="' + c + '" style="background-color:' + c + ';background-image:linear-gradient(' + c + ',' + c + ');"';
  // two-row checkerboard strip, same idea as the .checker strip on the site; drawn with table cells so no image is needed
  const row = (offset: number) => '<tr>' + Array.from({ length: 60 }, (_, i) => { const c = (i + offset) % 2 ? INK : PAPER; return '<td width="14" height="14" bgcolor="' + c + '" style="width:14px;height:14px;font-size:0;line-height:0;background-color:' + c + ';">&nbsp;</td>'; }).join("") + '</tr>';
  const checker = '<tr><td ' + bg(INK).replace(';"', ';padding:0;"') + '><div style="max-width:100%;overflow:hidden;font-size:0;line-height:0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">' + row(0) + row(1) + '</table></div></td></tr>';
  const html = [
'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>INNERG PULSE | Welcome</title>',
'<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800&family=Source+Serif+4:wght@400;600&display=swap" rel="stylesheet">',
'<style>:root{color-scheme:dark;supported-color-schemes:dark;}body{margin:0;padding:0;background:' + INK + ';}a{color:' + CREAM + ';}@media (max-width:620px){.wrap{width:100%!important;}.px{padding-left:20px!important;padding-right:20px!important;}.h1{font-size:52px!important;line-height:52px!important;}.cover{width:150px!important;height:auto!important;}}</style></head>',
'<body ' + bg(INK).replace(';"', ';margin:0;padding:0;"') + '>',
'<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your private link to the full Issue 01 is inside.</div>',
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' + bg(INK) + '><tr><td align="center" style="padding:0;">',
'<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" ' + bg(INK).replace(';"', ';width:600px;max-width:600px;"') + '>',
checker,
'<tr><td class="px" style="padding:26px 36px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>',
'<td width="52" valign="middle"><img src="' + SEAL + '" width="44" height="44" alt="INNERG INTEL seal" style="display:block;border-radius:50%;"></td>',
'<td valign="middle" style="font-family:' + sans + ';font-size:14px;font-weight:800;letter-spacing:4px;color:' + CREAM + ';">INNERG <span style="background-color:' + SIGNAL + ';color:' + INK + ';padding:3px 6px 3px 8px;">PULSE</span></td>',
'<td align="right" valign="middle" style="font-family:' + sans + ';font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:' + SIGNAL + ';">Issue 01 &middot; January 2027</td></tr></table></td></tr>',
'<tr><td class="px" style="padding:10px 36px 6px;"><div class="h1" style="font-family:' + display + ';font-size:72px;line-height:70px;font-weight:400;letter-spacing:1px;text-transform:uppercase;color:' + CREAM + ';">WELCOME, <span style="color:' + SIGNAL + ';">FAMILY</span></div></td></tr>',
'<tr><td class="px" align="center" style="padding:22px 36px 8px;"><img class="cover" src="' + COVER + '" width="200" height="260" alt="PULSE Issue 01, January 2027 cover" style="display:block;width:200px;height:260px;border:1px solid ' + RULE + ';"></td></tr>',
'<tr><td class="px" style="padding:18px 36px 30px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' + bg(PANEL).replace(';"', ';border:1px solid ' + RULE + ';border-top:4px solid ' + SIGNAL + ';"') + '><tr><td style="padding:26px 26px 24px;">',
'<p style="margin:0 0 16px;font-family:' + serif + ';font-size:18px;line-height:1.6;color:' + CREAM + ';">Family,</p>',
'<p style="margin:0 0 16px;font-family:' + serif + ';font-size:18px;line-height:1.6;color:' + CREAM + ';">You\'re confirmed. Thank you for subscribing. The full PULSE Issue 01 is yours.</p>',
'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px;"><tr><td bgcolor="' + SIGNAL + '" style="background-color:' + SIGNAL + ';background-image:linear-gradient(' + SIGNAL + ',' + SIGNAL + ');"><a href="' + esc(link) + '" style="display:inline-block;padding:15px 24px;font-family:' + sans + ';font-size:14px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:' + INK + ';text-decoration:none;white-space:nowrap;">Read the full Issue 01 &#8594;</a></td></tr></table>',
'<p style="margin:0 0 16px;font-family:' + serif + ';font-size:16px;line-height:1.6;color:' + CREAM + ';">This link is yours. It works for ' + LINK_DAYS + ' days. If it runs out, open it again and ask for a fresh one.</p>',
'<p style="margin:0;font-family:' + display + ';font-size:24px;line-height:26px;letter-spacing:1px;color:' + SIGNAL + ';">Mr G</p>',
'</td></tr></table></td></tr>',
'<tr><td class="px" style="padding:0 36px 22px;border-top:0;"><div style="border-top:1px solid ' + RULE + ';font-size:0;line-height:0;">&nbsp;</div>',
'<p style="margin:18px 0 8px;font-family:' + serif + ';font-size:15px;line-height:1.5;color:' + MUTED + ';">You get this because you confirmed your subscription to INNERG PULSE.</p>',
'<p style="margin:0 0 8px;font-family:' + sans + ';font-size:12px;letter-spacing:1px;color:' + MUTED + ';">INNERG INTEL &bull; 2026 &bull; <a href="' + SITE + '/" style="color:' + MUTED + ';">pulse.innergintel.study</a></p>',
'<p style="margin:0;font-family:' + sans + ';font-size:12px;letter-spacing:1px;color:' + MUTED + ';"><a href="' + esc(unsub) + '" style="color:' + MUTED + ';">Unsubscribe</a></p>',
'</td></tr>',
checker,
'</table></td></tr></table></body></html>',
  ].join("\n");
  const text = [
    "WELCOME, FAMILY",
    "",
    "Family,",
    "",
    "You're confirmed. Thank you for subscribing. The full PULSE Issue 01 is yours.",
    "",
    "Read the full Issue 01: " + link,
    "",
    "This link is yours. It works for " + LINK_DAYS + " days. If it runs out, open it again and ask for a fresh one.",
    "",
    "Mr G",
    "",
    "--",
    "You get this because you confirmed your subscription to INNERG PULSE.",
    "INNERG INTEL - 2026 - " + SITE + "/",
    "Unsubscribe: " + unsub,
    "",
  ].join("\n");
  return { subject: SUBJECT, html, text };
}

export function unsubHeaders(token: string) {
  return {
    "List-Unsubscribe": "<" + ONECLICK + encodeURIComponent(token) + "&list=all>, <mailto:innergintel@gmail.com?subject=unsubscribe>",
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

// Sends the welcome email. The caller decides who may receive it.
export async function sendWelcome(opts: { gmailPass: string; secret: string; to: string; subscriberId: string; unsubscribeToken: string; test?: boolean; now?: number }) {
  const now = opts.now ?? Date.now();
  const payload: LinkPayload = { s: opts.subscriberId, e: Math.floor(now / 1000) + LINK_DAYS * 86400 };
  if (opts.test) payload.t = 1;
  const token = await makeLinkToken(opts.secret, payload);
  const mail = welcomeEmail(linkUrl(token), opts.unsubscribeToken);
  const subject = opts.test ? "[TEST] " + mail.subject : mail.subject;
  const tx = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: "innergintel@gmail.com", pass: opts.gmailPass } });
  const info = await tx.sendMail({ from: FROM, replyTo: REPLY_TO, to: opts.to, subject, html: mail.html, text: mail.text, headers: unsubHeaders(opts.unsubscribeToken) });
  return { messageId: info.messageId ?? null, subject, expiresAt: new Date(payload.e * 1000).toISOString(), link: linkUrl(token) };
}

export function page(title: string, body: string, status = 200) {
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(title) + ' | INNERG PULSE</title></head>\n' +
    '<body style="margin:0;background:#F3EBDD;color:#1E1414;font-family:Georgia,\'Times New Roman\',serif;">\n' +
    '<main style="max-width:520px;margin:48px auto;padding:28px;background:#FBF6EC;border:2px solid #1E1414;border-right:6px solid #1E1414;border-bottom:6px solid #1E1414;">\n' +
    '<div style="font-family:\'Courier New\',monospace;font-size:13px;font-weight:700;letter-spacing:5px;">INNERG <span style="background:#1E1414;color:#F3EBDD;padding:3px 6px;">PULSE</span></div>\n' +
    '<h1 style="font-size:30px;margin:22px 0 12px;">' + esc(title) + '</h1>\n' + body + '\n</main></body></html>';
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" } });
}

export function requestForm(note: string) {
  return '<p style="font-size:17px;line-height:1.6;">' + esc(note) + '</p>\n' +
    '<form method="post" style="margin-top:18px;">\n' +
    '<label for="email" style="display:block;font-family:\'Courier New\',monospace;font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">Your email</label>\n' +
    '<input id="email" name="email" type="email" required autocomplete="email" style="width:100%;box-sizing:border-box;padding:12px;border:2px solid #1E1414;font-size:16px;background:#fff;">\n' +
    '<button type="submit" style="margin-top:14px;padding:14px 20px;background:#1E1414;color:#F3EBDD;border:0;font-family:\'Courier New\',monospace;font-size:13px;font-weight:700;letter-spacing:3px;text-transform:uppercase;cursor:pointer;">Send me a new link</button>\n' +
    '</form>';
}
