import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.112.4";
import { markPulseSubscriber, requestAuthOtp, revokeAuthSession, verifyAuthOtp } from "./auth.mjs";
import { handlePulse } from "./handler.mjs";
import { sendWelcome } from "../_shared/welcome.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const authUrl = supabaseUrl ? `${supabaseUrl}/auth/v1` : "";

const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve((req) => handlePulse(req, {
  subscribeGate: async (email: string, ip: string) => {
    const { data, error } = await db.rpc("pulse_subscribe_gate", { p_email: email, p_ip: ip });
    if (error) throw new Error("subscribe_gate_failed");
    return data;
  },
  markPending: async (email: string) => {
    const { data, error } = await db.rpc("pulse_mark_pending", { p_email: email });
    if (error) throw new Error("mark_pending_failed");
    return data;
  },
  confirmGate: async (email: string, code: string, ip: string) => {
    const { data, error } = await db.rpc("pulse_confirm_gate", { p_email: email, p_code: code, p_ip: ip });
    if (error) throw new Error("confirm_gate_failed");
    return data;
  },
  activate: async (email: string, authUserId: string, lists: { pulse: boolean, tech: boolean, wisdom: boolean, ownyourweb: boolean, labor: boolean, magazine: boolean }) => {
    const { data, error } = await db.rpc("pulse_activate_lists", { p_email: email, p_auth_user_id: authUserId, p_pulse: lists.pulse, p_tech: lists.tech, p_wisdom: lists.wisdom, p_ownyourweb: lists.ownyourweb, p_labor: lists.labor, p_magazine: lists.magazine === true });
    if (error) throw new Error("activate_failed");
    return data;
  },
  unsubscribe: async (token: string, ip: string, list: string) => {
    const { data, error } = await db.rpc("pulse_unsubscribe_list", { p_token: token, p_ip: ip, p_list: list });
    if (error) throw new Error("unsubscribe_failed");
    return data;
  },
  requestOtp: (email: string) => requestAuthOtp({ authUrl, anonKey, fetchImpl: fetch, email }),
  verifyOtp: (email: string, code: string) => verifyAuthOtp({ authUrl, anonKey, fetchImpl: fetch, email, code }),
  markPulse: (user: { id: string, app_metadata?: Record<string, unknown> }) => markPulseSubscriber({
    authUrl,
    serviceKey,
    fetchImpl: fetch,
    user,
  }),
  revokeSession: (accessToken: string) => revokeAuthSession({ authUrl, anonKey, fetchImpl: fetch, accessToken }),
  // Flag, default ON (prepared, not deployed): the welcome email is sent unless the secret PULSE_WELCOME_ISSUE is exactly "off".
  ...((Deno.env.get("PULSE_WELCOME_ISSUE") ?? "").trim().toLowerCase() !== "off" ? {
    sendWelcome: async (email: string) => {
      const pass = Deno.env.get("PULSE_GMAIL_APP_PASSWORD") ?? "";
      if (!pass) return;
      const { data: sub } = await db.from("pulse_subscribers").select("id,email,status,confirmed_at,unsubscribe_token").eq("email", email).maybeSingle();
      if (!sub || sub.status !== "active" || !sub.confirmed_at || !sub.unsubscribe_token) return;
      await sendWelcome({ gmailPass: pass, secret: serviceKey, to: sub.email, subscriberId: sub.id, unsubscribeToken: sub.unsubscribe_token });
    },
  } : {}),
}));
