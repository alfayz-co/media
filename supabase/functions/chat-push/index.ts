// دالة chat-push: بتبعت إشعار لأجهزة صاحب الموقع لما زائر يكتب في «تحدث مع موظف».
// GET ?key=1  → المفتاح العام (VAPID) عشان الجهاز يشترك في الإشعارات (مش سري).
// POST        → من قاعدة البيانات فقط (الهيدر x-hook-secret لازم يطابق PUSH_HOOK_SECRET).
// المفاتيح: الدالة بتعمل مفاتيح VAPID لوحدها أول مرة وتحفظها في جدول push_keys (مقفول)، والمفتاح السري
// بيتعمل في قاعدة البيانات (ملف 005). لو فيه secrets من GitHub Actions بتتستخدم لما الجدول يكون فاضي.
// ومفيش أي مفتاح مكتوب هنا.
import webpush from "npm:web-push@3.6.7";

const ENV_PUB = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const ENV_PRIV = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const SUBJ = Deno.env.get("VAPID_SUBJECT") ?? "https://alfayz-co.github.io/media/";
const ENV_HOOK = Deno.env.get("PUSH_HOOK_SECRET") ?? "";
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

// المفاتيح من جدول push_keys، ولو مفاتيح VAPID مش موجودة بتتعمل مرة واحدة وتتحفظ
type Keys = { pub: string; priv: string; hook: string };
let cache: Keys | null = null;
async function keys(): Promise<Keys> {
  if (cache && cache.pub && cache.priv) return cache;
  let row: { vapid_pub?: string; vapid_priv?: string; hook?: string } = {};
  if (SB && SRK) {
    const r = await rest("push_keys?id=eq.1&select=vapid_pub,vapid_priv,hook");
    if (r.ok) { const a = await r.json(); if (Array.isArray(a) && a[0]) row = a[0]; }
  }
  let pub = row.vapid_pub ?? "", priv = row.vapid_priv ?? "";
  if (!pub || !priv) {
    if (ENV_PUB && ENV_PRIV) { pub = ENV_PUB; priv = ENV_PRIV; }
    else if (SB && SRK && row.hook) {
      const k = webpush.generateVAPIDKeys();
      // نحفظها بس لو لسه محدش حفظ (عشان لو طلبين جم مع بعض)
      const w = await rest("push_keys?id=eq.1&vapid_pub=is.null", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ vapid_pub: k.publicKey, vapid_priv: k.privateKey }) });
      const a = w.ok ? await w.json() : [];
      if (Array.isArray(a) && a.length) { pub = k.publicKey; priv = k.privateKey; }
      else { const r2 = await rest("push_keys?id=eq.1&select=vapid_pub,vapid_priv"); const b = r2.ok ? await r2.json() : []; pub = b[0]?.vapid_pub ?? ""; priv = b[0]?.vapid_priv ?? ""; }
    }
  }
  cache = { pub, priv, hook: row.hook || ENV_HOOK };
  return cache;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method === "GET") { const k = await keys().catch(() => null); return json({ key: k?.pub ?? "" }); }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const K = await keys().catch(() => null);
  if (!K || !same(req.headers.get("x-hook-secret") ?? "", K.hook)) return json({ error: "denied" }, 401);
  if (!K.pub || !K.priv || !SB || !SRK) return json({ error: "not configured" }, 500);

  let d: { thread?: string; order?: number | string; name?: string; body?: string };
  try { d = await req.json(); } catch { return json({ error: "bad" }, 400); }
  const isOrder = d.order != null && /^\d{1,12}$/.test(String(d.order));
  const payload = JSON.stringify({
    title: (isOrder ? "📥 طلب جديد من " : "💬 رسالة جديدة من ") + String(d.name ?? "زائر").slice(0, 60),
    body: String(d.body ?? "").slice(0, 200),
    thread: isOrder ? "" : String(d.thread ?? "").replace(/[^\w-]/g, "").slice(0, 60),
    order: isOrder ? String(d.order) : "",
  });

  webpush.setVapidDetails(SUBJ, K.pub, K.priv);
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
      if (code === 404 || code === 410 || code === 403) await rest("push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), { method: "DELETE" });
    }
  }));
  return json({ sent, total: subs.length });
});
