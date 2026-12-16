# Subscriber welcome email with the full Issue 01 link

Status: staging only. Live innerg-pulse (v10) and pulse-send (v9) are unchanged. The welcome email is OFF for real subscribers.

## Pieces
- Private storage bucket "pulse-issues" (public = false, PDF only, 20 MB limit). No storage policies name it, so only the service role can read it. Object: issue-01/PULSE_Issue01_Jan2027.pdf (sha256 c2a5a644...85897, same as the handoff PDF).
- innerg-pulse-welcome-test (staging edge function, verify_jwt off, does its own checks):
  - GET ?t=<token>: checks the signed link token. Valid and subscriber still confirmed: 302 to a fresh signed storage URL that lasts 10 minutes. Expired: 410 page with a "Send me a new link" form. Bad or tampered: 404 page.
  - POST form email=: sends a fresh welcome email. While PULSE_WELCOME_ISSUE is not "on", only the test inbox innergintel@gmail.com can get one. The reply is the same generic message either way.
  - POST JSON with header x-welcome-admin: status, seed_pdf, make_link (test links, can be pre-expired), send_test (innergintel only). Only the sha256 of the admin key is in the code; the key is kept outside the repo.
- _shared/welcome.ts: link tokens, email copy (HTML + text), sender.
- innerg-pulse/ (copy of live v10 plus a hook): after a successful confirm, sends the welcome email only if the secret PULSE_WELCOME_ISSUE is exactly "on". Not deployed. With the flag off it is not wired, and responses and backend calls match v10 (see tests).
- tests/welcome_test.ts: deno run --allow-all supabase/functions/tests/welcome_test.ts

## Links
The email link is a token: base64url({subscriber id, expiry}) + HMAC-SHA256 signature, key derived from the service role key. Valid 7 days. Each click issues a new 10-minute storage URL, so the link in the email keeps working for 7 days. After that, the expired page lets the subscriber ask for a new link by email. A link stops working if the subscriber is no longer confirmed.

Why this instead of a 7-day signed storage URL in the email: a signed storage URL cannot be revoked, and once it expires the subscriber has no way back in. The token endpoint checks on every click that the subscriber is still confirmed, and gives a way to get a new link. It is one small function, no new table.

## Switch on for real subscribers
1. Deploy innerg-pulse from this folder (index.ts, handler.mjs, auth.mjs, ../_shared/welcome.ts). With the flag unset, behavior stays as today.
2. Set the secret PULSE_WELCOME_ISSUE=on. From then on each successful confirm sends the welcome email, and the "Send me a new link" form works for any confirmed subscriber.

Keep innerg-pulse-welcome-test deployed: it serves the links in the emails.
