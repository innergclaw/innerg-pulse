import {postPulse} from "../pulse.js"
const homepage = "https://innergintel.study"
const protocol = "innerg-pulse-signup-v1"
const allowed = new Set(["code_sent", "confirmed", "invalid_email", "invalid_code", "rate_limited"])
let working = false
window.addEventListener("message", async (event) => {
  if (event.origin !== homepage || event.source !== window.parent || window.parent === window) return
  const msg = event.data
  if (!msg || msg.protocol !== protocol || typeof msg.id !== "string" || msg.id.length > 80) return
  const send = (status) => window.parent.postMessage({protocol,id:msg.id,status}, homepage)
  if (working) return send("rate_limited")
  const email = typeof msg.email === "string" ? msg.email.trim() : ""
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send("invalid_email")
  let body
  if (msg.action === "subscribe" && msg.consent === true) {
    body = {action:"subscribe",email,pulse_hp:typeof msg.honeypot === "string" ? msg.honeypot.slice(0,120) : ""}
  } else if (msg.action === "confirm" && typeof msg.code === "string" && /^\d{8}$/.test(msg.code)) {
    body = {action:"confirm",email,code:msg.code,lists:{pulse:true,tech:false,wisdom:false,ownyourweb:false,labor:false}}
  } else return send("invalid_code")
  working = true
  try {
    const result = await postPulse(body)
    send(allowed.has(result.status) ? result.status : "unavailable")
  } catch {
    send("unavailable")
  } finally {
    working = false
  }
})
