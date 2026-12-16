import { handlePulse, readLists } from "../innerg-pulse/handler.mjs";

let fails = 0;
const check = (name: string, ok: boolean, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (extra ? " ~ " + extra : "")); if (!ok) fails++; };

function deps(calls: any[], opts: { verified?: boolean } = {}) {
  return {
    subscribeGate: async () => ({ status: "ok" }),
    markPending: async () => ({ status: "pending" }),
    confirmGate: async () => ({ status: "ok" }),
    activate: async (_e: string, _u: string, lists: unknown) => { calls.push(lists); return { status: "confirmed" }; },
    unsubscribe: async (_t: string, _ip: string, list: string) => { calls.push("unsub " + list); return { status: "unsubscribed" }; },
    requestOtp: async () => ({ status: "sent" }),
    verifyOtp: async () => opts.verified === false ? { status: "invalid_code" } : { status: "verified", accessToken: "t", user: { id: "u1", app_metadata: {} } },
    markPulse: async () => true,
    revokeSession: async () => true,
    sendWelcome: async (e: string) => { calls.push("welcome " + e); },
  };
}
async function confirm(lists: unknown, opts: { verified?: boolean } = {}) {
  const calls: any[] = [];
  const r = await handlePulse(new Request("https://x/", { method: "POST", headers: { "content-type": "application/json", origin: "https://pulse.innergintel.study" }, body: JSON.stringify({ action: "confirm", email: "reader@example.com", code: "12345678", lists }) }), deps(calls, opts));
  return { status: r.status, body: await r.text(), calls };
}

let r = await confirm({ magazine: true });
check("magazine only: saved as magazine, not defaulted to pulse", JSON.stringify(r.calls[0]) === JSON.stringify({ pulse: false, tech: false, wisdom: false, ownyourweb: false, labor: false, magazine: true }), JSON.stringify(r.calls[0]));
check("magazine only: confirmed, welcome sent once on the same path", r.body === '{"status":"confirmed"}' && r.calls.filter((c) => String(c).startsWith("welcome")).length === 1);

r = await confirm({ pulse: true });
check("pulse only: unchanged, magazine false", JSON.stringify(r.calls[0]) === JSON.stringify({ pulse: true, tech: false, wisdom: false, ownyourweb: false, labor: false, magazine: false }));
r = await confirm({ labor: true });
check("labor only: unchanged, magazine false", JSON.stringify(r.calls[0]) === JSON.stringify({ pulse: false, tech: false, wisdom: false, ownyourweb: false, labor: true, magazine: false }));
r = await confirm({ magazine: true, labor: true, pulse: true });
check("magazine + pulse + labor: all three saved", r.calls[0].magazine && r.calls[0].labor && r.calls[0].pulse);
r = await confirm({});
check("no lists: still defaults to pulse, magazine false", r.calls[0].pulse === true && r.calls[0].magazine === false);
r = await confirm({ magazine: "yes" });
check("magazine must be boolean true", r.calls[0].magazine === false && r.calls[0].pulse === true);
r = await confirm({ magazine: true }, { verified: false });
check("bad code with magazine: nothing saved, no welcome", r.body === '{"status":"invalid_code"}' && r.calls.length === 0);

{
  const calls: any[] = [];
  const res = await handlePulse(new Request("https://x/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "unsubscribe", token: "a".repeat(64), list: "magazine" }) }), deps(calls));
  check("unsubscribe list=magazine passes through", calls[0] === "unsub magazine" && (await res.text()) === '{"status":"unsubscribed"}');
}
check("readLists exported", typeof readLists === "function");
console.log(fails ? fails + " FAILED" : "ALL PASS");
if (fails) Deno.exit(1);
