import { handlePulse as live } from "/workspace/pulse-welcome/live/innerg-pulse/handler.mjs";
import { handlePulse as next } from "../innerg-pulse/handler.mjs";
import { makeLinkToken, readLinkToken, welcomeEmail } from "../_shared/welcome.ts";

let fails = 0;
const check = (name: string, ok: boolean, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (extra ? " ~ " + extra : "")); if (!ok) fails++; };

function deps(opts: { verified?: boolean; calls: string[]; sendWelcome?: (e: string) => Promise<void> }) {
  const d: any = {
    subscribeGate: async () => ({ status: "ok" }),
    markPending: async () => ({ status: "pending" }),
    confirmGate: async () => ({ status: "ok" }),
    activate: async (_e: string, _u: string, lists: unknown) => { opts.calls.push("activate " + JSON.stringify(lists)); return { status: "confirmed" }; },
    unsubscribe: async () => ({ status: "unsubscribed" }),
    requestOtp: async () => ({ status: "sent" }),
    verifyOtp: async () => opts.verified === false ? { status: "invalid_code" } : { status: "verified", accessToken: "t", user: { id: "u1", app_metadata: {} } },
    markPulse: async () => { opts.calls.push("markPulse"); return true; },
    revokeSession: async () => true,
  };
  if (opts.sendWelcome) d.sendWelcome = opts.sendWelcome;
  return d;
}
const req = (body: unknown) => new Request("https://x/functions/v1/innerg-pulse", { method: "POST", headers: { "content-type": "application/json", origin: "https://pulse.innergintel.study" }, body: JSON.stringify(body) });
async function run(h: any, d: any, body: unknown) {
  const r = await h(req(body), d);
  return { status: r.status, body: await r.text(), headers: [...r.headers.entries()].filter(([k]: string[]) => k !== "date") };
}

const cases: [string, unknown, boolean?][] = [
  ["confirm ok", { action: "confirm", email: "reader@example.com", code: "123456", lists: { pulse: true, labor: true } }],
  ["confirm bad code", { action: "confirm", email: "reader@example.com", code: "000000" }, false],
  ["subscribe", { action: "subscribe", email: "reader@example.com", pulse_hp: "" }],
  ["subscribe honeypot", { action: "subscribe", email: "reader@example.com", pulse_hp: "bot" }],
  ["unsubscribe", { action: "unsubscribe", token: "a".repeat(64), list: "pulse" }],
  ["invalid action", { action: "nope" }],
];
for (const [name, body, verified] of cases) {
  const c1: string[] = [], c2: string[] = [];
  const a = await run(live, deps({ calls: c1, verified }), body);
  const b = await run(next, deps({ calls: c2, verified }), body); // flag OFF: no sendWelcome dep
  check("flag off, " + name + ": same status, body, headers, same backend calls", JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(c1) === JSON.stringify(c2.map((c) => c.replace(',"magazine":false', ''))), a.status + " " + a.body);
}

// flag ON
{
  const sent: string[] = [];
  const c: string[] = [];
  const r = await run(next, deps({ calls: c, sendWelcome: async (e) => { sent.push(e); } }), { action: "confirm", email: "reader@example.com", code: "123456" });
  check("flag on, confirm ok: welcome sent once, response confirmed", sent.length === 1 && sent[0] === "reader@example.com" && r.body === '{"status":"confirmed"}');
  const sent2: string[] = [];
  const r2 = await run(next, deps({ calls: [], verified: false, sendWelcome: async (e) => { sent2.push(e); } }), { action: "confirm", email: "reader@example.com", code: "000000" });
  check("flag on, bad code: no welcome", sent2.length === 0 && r2.body === '{"status":"invalid_code"}');
  const r3 = await run(next, deps({ calls: [], sendWelcome: async () => { throw new Error("smtp down"); } }), { action: "confirm", email: "reader@example.com", code: "123456" });
  check("flag on, welcome send fails: confirm still confirmed", r3.status === 200 && r3.body === '{"status":"confirmed"}');
  const t0 = Date.now();
  const r4 = await run(next, deps({ calls: [], sendWelcome: () => new Promise(() => {}) }), { action: "confirm", email: "reader@example.com", code: "123456" });
  check("flag on, welcome send hangs: confirm returns after ~8 s cap", r4.body === '{"status":"confirmed"}' && Date.now() - t0 < 9500, (Date.now() - t0) + " ms");
  const sent5: string[] = [];
  await run(next, deps({ calls: [], sendWelcome: async (e) => { sent5.push(e); } }), { action: "subscribe", email: "reader@example.com" });
  check("flag on, subscribe step: no welcome before confirm", sent5.length === 0);
}

// link tokens
{
  const secret = "unit-test-secret";
  const now = Date.now();
  const tok = await makeLinkToken(secret, { s: "sub-1", e: Math.floor(now / 1000) + 7 * 86400 });
  const ok = await readLinkToken(secret, tok, now);
  check("token: valid link reads back subscriber", ok.ok && ok.p.s === "sub-1");
  const late = await readLinkToken(secret, tok, now + 7 * 86400 * 1000 + 1000);
  check("token: expired after 7 days", !late.ok && late.reason === "expired");
  const [b, s] = tok.split(".");
  const bad = await readLinkToken(secret, b + "." + (s[0] === "A" ? "B" : "A") + s.slice(1), now);
  check("token: tampered signature rejected", !bad.ok && bad.reason === "invalid");
  const forged = await makeLinkToken("other-secret", { s: "sub-2", e: Math.floor(now / 1000) + 100 });
  const f = await readLinkToken(secret, forged, now);
  check("token: signed with another key rejected", !f.ok);
  const other = await makeLinkToken(secret, { s: "sub-2", e: Math.floor(now / 1000) + 100 });
  check("token: different subscribers get different links", other !== tok);
}

// copy rules
{
  const m = welcomeEmail("https://example.com/link", "a".repeat(64));
  const all = m.subject + m.html + m.text;
  check("copy: no em dash", !all.includes("\u2014"));
  check("copy: no banned two-letter word", !/\bA\x49\b/.test(all));
  check("copy: Family, Mr G, one button label", m.text.includes("Family,") && m.text.includes("Mr G") && (m.html.match(/Read the full Issue 01/g) ?? []).length === 1);
  check("copy: unsubscribe link with list=all", m.html.includes("unsubscribe/?token=" + "a".repeat(64) + "&amp;list=all"));
}
console.log(fails ? fails + " FAILED" : "ALL PASS");
if (fails) Deno.exit(1);
