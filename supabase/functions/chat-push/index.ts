// دالة chat-push: بتبعت إشعار لأجهزة صاحب الموقع لما زائر يكتب في «تحدث مع موظف».
// GET ?key=1  → المفتاح العام (VAPID) عشان الجهاز يشترك في الإشعارات (مش سري).
// POST        → من قاعدة البيانات فقط (الهيدر x-hook-secret لازم يطابق PUSH_HOOK_SECRET).
// المفاتيح بتتحط كـ secrets في Supabase من GitHub Actions، ومفيش أي مفتاح مكتوب هنا.
import webpush from "npm:web-push@3.6.7";

const PUB = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const PRIV = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const SUBJ = Deno.env.get("VAPID_SUBJECT") ?? "https://alfayz-co.github.io/media/";
const HOOK = Deno.env.get("PUSH_HOOK_SECRET") ?? "";
const SB = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

function same(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const rest = (path: string, init: RequestInit = {}) =>
  fetch(SB + "/rest/v1/" + path, { ...init, headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json", ...(init.headers ?? {}) } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method === "GET") return json({ key: PUB });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!same(req.headers.get("x-hook-secret") ?? "", HOOK)) return json({ error: "denied" }, 401);
  if (!PUB || !PRIV || !SB || !SRK) return json({ error: "not configured" }, 500);

  let d: { thread?: string; name?: string; body?: string };
  try { d = await req.json(); } catch { return json({ error: "bad" }, 400); }
  const payload = JSON.stringify({
    title: "💬 رسالة جديدة من " + String(d.name ?? "زائر").slice(0, 60),
    body: String(d.body ?? "").slice(0, 200),
    thread: String(d.thread ?? "").replace(/[^\w-]/g, "").slice(0, 60),
  });

  webpush.setVapidDetails(SUBJ, PUB, PRIV);
  const r = await rest("push_subs?select=endpoint,p256dh,auth");
  if (!r.ok) return json({ error: "subs " + r.status }, 500);
  const subs: { endpoint: string; p256dh: string; auth: string }[] = await r.json();
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, urgency: "high" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await rest("push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), { method: "DELETE" });
    }
  }));
  return json({ sent, total: subs.length });
});
