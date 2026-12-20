// API yardımcıları: yöntem kontrolü, IP başına hız sınırı, gövde boyutu, çerez okuma, hata biçimi.
// Hız sınırı sunucu örneği başınadır (Vercel'de soğuk başlatmada sıfırlanır); kötüye kullanıma karşı ilk set.
import crypto from "node:crypto";

const kovalar = new Map(); // ip|rota -> { n, sifirla }
const SINIR = { oneri: 400, paylas: 40, akis: 400, kota: 300, bagis: 30, yonetici: 30, firca: 300 };
const PENCERE_MS = 10 * 60 * 1000;

function sinirli(ip, rota) {
  const k = `${ip}|${rota}`;
  const simdi = Date.now();
  const b = kovalar.get(k);
  if (!b || b.sifirla < simdi) {
    kovalar.set(k, { n: 1, sifirla: simdi + PENCERE_MS });
    return false;
  }
  b.n++;
  return b.n > (SINIR[rota] || 60);
}

export const hata = (mesaj, status = 400, ek = {}) => Object.assign(new Error(mesaj), { status, ...ek });

export function cerezler(req) {
  const out = {};
  for (const p of String(req.headers?.cookie || "").split(";")) {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  }
  return out;
}

/** Tarayıcının ürettiği rastgele cihaz kimliği; depoda yalnızca özeti tutulur */
export function cihazOzeti(cihaz) {
  if (typeof cihaz !== "string" || !/^[0-9a-f-]{20,64}$/i.test(cihaz)) throw hata("Cihaz kimliği geçersiz; sayfayı yenile.");
  return crypto.createHash("sha256").update(`kelimesiz:${cihaz.toLowerCase()}`).digest("hex").slice(0, 20);
}

export function withApi(fn, { rota, method = "POST", maxBytes = 20_000 } = {}) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== method) {
      res.setHeader("Allow", method);
      return res.status(405).json({ error: "Yöntem desteklenmiyor." });
    }
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
    if (sinirli(ip, rota)) return res.status(429).json({ error: "Çok fazla istek. Birkaç dakika sonra yeniden dene." });
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (method === "POST") {
      if (!body || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ error: "Geçersiz istek gövdesi." });
      if (Buffer.byteLength(JSON.stringify(body)) > maxBytes) return res.status(413).json({ error: "İstek çok büyük." });
    }
    try {
      const out = await fn(body || {}, req, res);
      return res.status(200).json(out);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(`[${rota}]`, e);
      return res.status(status).json({ error: status >= 500 && !e.status ? "Beklenmeyen bir hata oldu." : e.message, ...(e.kota ? { kota: e.kota } : {}) });
    }
  };
}
