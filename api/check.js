// Free website check (hameed.pro/tools/website-check), 18 Dec 2026.
// GET /api/check?url=example.co.uk -> plain checks on the page's HTML. No Google quota, nothing stored.
// Safety: http(s) only, public addresses only (no localhost or private ranges), 10 s timeout, 3 MB cap.
const dns = require("dns").promises;
const net = require("net");

const PRIVATE = [/^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:(10|127|192\.168|169\.254)\./i];
const isPrivate = ip => PRIVATE.some(r => r.test(ip));

async function safeHost(host) {
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) return false;
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map(a => a.address);
  return ips.length && !ips.some(isPrivate);
}

async function get(url, method = "GET", hops = 0) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || !(await safeHost(u.hostname))) throw new Error("blocked");
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  const t0 = Date.now();
  try {
    const r = await fetch(u, { method, redirect: "manual", signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) hameed.pro website check", Accept: "text/html,*/*" } });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location") && hops < 5) return get(new URL(r.headers.get("location"), u).href, method, hops + 1);
    let body = "";
    if (method === "GET") {
      const reader = r.body.getReader(), dec = new TextDecoder(); let n = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; body += dec.decode(value, { stream: true }); if (n > 3e6) { ctl.abort(); break; } }
    }
    return { status: r.status, url: u.href, ms: Date.now() - t0, headers: r.headers, body };
  } finally { clearTimeout(t); }
}

const attr = (tag, name) => { const m = tag.match(new RegExp(name + "\\s*=\\s*([\"'])(.*?)\\1", "i")); return m ? m[2] : ""; };
const meta = (html, key) => { for (const t of html.match(/<meta\b[^>]*>/gi) || []) if (new RegExp("(name|property)\\s*=\\s*[\"']" + key + "[\"']", "i").test(t)) return attr(t, "content"); return ""; };

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "s-maxage=600");
  let raw = String((req.query && req.query.url) || "").trim();
  if (!raw) return res.status(400).json({ error: "no url" });
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  let page;
  try { page = await get(raw); }
  catch (e) {
    try { page = await get(raw.replace(/^https:/i, "http:")); } // some old sites have no https at all
    catch { return res.status(200).json({ ok: false, error: "unreachable" }); }
  }
  const html = page.body, checks = [];
  const add = (id, label, pass, note, weight) => checks.push({ id, label, pass, note, weight });
  const kb = Math.round(Buffer.byteLength(html) / 1024);

  add("reach", "Site loads", page.status < 400, page.status < 400 ? "status " + page.status : "error " + page.status, 15);
  add("https", "Secure (https)", page.url.startsWith("https:"), page.url.startsWith("https:") ? "yes" : "not secure", 15);
  add("speed", "Server answers quickly", page.ms < 1200, (page.ms / 1000).toFixed(1) + " s", 12);
  const vp = (html.match(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/i) || [""])[0];
  add("mobile", "Set up for phone screens", /width\s*=\s*device-width/i.test(vp), vp ? "yes" : "missing", 15);
  const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim();
  add("title", "Page title for Google", title.length >= 10 && title.length <= 75, title ? title.length + " characters" : "missing", 10);
  const desc = meta(html, "description");
  add("desc", "Description for Google", desc.length >= 50 && desc.length <= 170, desc ? desc.length + " characters" : "missing", 10);
  add("h1", "Main heading (H1)", /<h1\b/i.test(html), /<h1\b/i.test(html) ? "present" : "missing", 5);
  add("share", "Preview when shared", !!meta(html, "og:image"), meta(html, "og:image") ? "present" : "no image set", 5);
  add("weight", "Page size", kb < 400, kb + " KB of HTML", 5);
  const years = (html.match(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d\d)/gi) || []).map(s => +s.match(/20\d\d/g).pop());
  const yr = years.length ? Math.max(...years) : 0, now = new Date().getFullYear();
  if (yr) add("fresh", "Looks up to date", yr >= now - 1, "copyright " + yr, 4);
  add("data", "Business details for Google", /application\/ld\+json/i.test(html), /application\/ld\+json/i.test(html) ? "present" : "missing", 4);

  // the first few images: how heavy are they?
  const imgs = [...new Set((html.match(/<img\b[^>]*>/gi) || []).map(t => attr(t, "src")).filter(s => s && !s.startsWith("data:")))].slice(0, 8);
  let heavy = 0, sized = 0;
  await Promise.all(imgs.map(async s => {
    try { const r = await get(new URL(s, page.url).href, "HEAD"); const n = +r.headers.get("content-length") || 0; if (n) { sized++; if (n > 400 * 1024) heavy++; } } catch {}
  }));
  if (sized) add("images", "Image sizes", heavy === 0, heavy ? heavy + " of " + sized + " photos over 400 KB" : "fine", 10);

  const total = checks.reduce((s, c) => s + c.weight, 0), got = checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0);
  res.status(200).json({ ok: true, url: page.url, score: Math.round(got / total * 100), ms: page.ms, title, checks });
};
