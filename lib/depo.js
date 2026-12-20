// Kalıcı depo: Upstash Redis (Vercel'in Storage sekmesinden bağlanır, REST API ile). Ortam değişkenleri yoksa
// bellekte tutulur: yerel geliştirme ve testler için. Vercel'de bellek her soğuk başlatmada sıfırlanır; admin
// paneli bunu açıkça uyarır.
const env = (k) => (process.env[k] || "").trim();

function upstashAyar() {
  const url = env("KV_REST_API_URL") || env("UPSTASH_REDIS_REST_URL");
  const token = env("KV_REST_API_TOKEN") || env("UPSTASH_REDIS_REST_TOKEN");
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

// ---------------------------------------------------------------- bellek (Redis komutlarının küçük bir alt kümesi)
const bellek = globalThis.__kelimesizBellek || (globalThis.__kelimesizBellek = { v: new Map(), son: new Map() });
function canli(k) {
  const s = bellek.son.get(k);
  if (s && s < Date.now()) { bellek.v.delete(k); bellek.son.delete(k); }
  return bellek.v.get(k);
}
function bellekKomut([ad, k, ...arg]) {
  ad = ad.toUpperCase();
  const v = canli(k);
  switch (ad) {
    case "GET": return v ?? null;
    case "SET": {
      bellek.v.set(k, String(arg[0]));
      const ex = arg.findIndex((x) => String(x).toUpperCase() === "EX");
      if (ex >= 0) bellek.son.set(k, Date.now() + Number(arg[ex + 1]) * 1000); else bellek.son.delete(k);
      return "OK";
    }
    case "DEL": { const var_ = bellek.v.delete(k); bellek.son.delete(k); return var_ ? 1 : 0; }
    case "INCRBY": { const n = Number(v || 0) + Number(arg[0]); bellek.v.set(k, String(n)); return n; }
    case "EXPIRE": if (bellek.v.has(k)) bellek.son.set(k, Date.now() + Number(arg[0]) * 1000); return 1;
    case "LPUSH": { const l = v || []; l.unshift(...arg.map(String).reverse()); bellek.v.set(k, l); return l.length; }
    case "LRANGE": { const l = v || []; const s = Number(arg[0]); const e = Number(arg[1]); return l.slice(s, e < 0 ? l.length + e + 1 : e + 1); }
    case "LTRIM": { const l = v || []; const s = Number(arg[0]); const e = Number(arg[1]); bellek.v.set(k, l.slice(s, e < 0 ? l.length + e + 1 : e + 1)); return "OK"; }
    case "LREM": { const l = (v || []).filter((x) => x !== String(arg[1])); const n = (v || []).length - l.length; bellek.v.set(k, l); return n; }
    case "LLEN": return (v || []).length;
    case "HSET": { const h = v || {}; for (let i = 0; i < arg.length; i += 2) h[arg[i]] = String(arg[i + 1]); bellek.v.set(k, h); return 1; }
    case "HGETALL": { const h = v || {}; return Object.entries(h).flat(); }
    case "HINCRBY": { const h = v || {}; h[arg[0]] = String(Number(h[arg[0]] || 0) + Number(arg[1])); bellek.v.set(k, h); return Number(h[arg[0]]); }
    case "HMGET": { const h = v || {}; return arg.map((f) => h[f] ?? null); }
    case "HDEL": { const h = v || {}; let n = 0; for (const f of arg) if (f in h) { delete h[f]; n++; } return n; }
    case "SADD": { const st = v || new Set(); const n0 = st.size; arg.forEach((x) => st.add(String(x))); bellek.v.set(k, st); return st.size - n0; }
    case "SREM": { const st = v || new Set(); let n = 0; arg.forEach((x) => { if (st.delete(String(x))) n++; }); bellek.v.set(k, st); return n; }
    case "SISMEMBER": return v && v.has(String(arg[0])) ? 1 : 0;
    case "SCARD": return v ? v.size : 0;
    case "EXISTS": return v != null ? 1 : 0;
    default: throw new Error(`Bellek deposu bu komutu bilmiyor: ${ad}`);
  }
}

// ---------------------------------------------------------------- ortak arayüz
export const kalici = () => Boolean(upstashAyar());

/** Komutları sırayla çalıştırır (Upstash'te tek istekte: pipeline). Her komut ["GET", "anahtar"] biçimindedir. */
export async function calistir(...komutlar) {
  const u = upstashAyar();
  if (!u) return komutlar.map(bellekKomut);
  const res = await fetch(`${u.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(komutlar.map((c) => c.map(String))),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw Object.assign(new Error(`Depoya ulaşılamadı (HTTP ${res.status}).`), { status: 503 });
  const j = await res.json();
  return j.map((x) => {
    if (x.error) throw Object.assign(new Error(`Depo hatası: ${x.error}`), { status: 503 });
    return x.result;
  });
}
export const komut = async (...c) => (await calistir(c))[0];
export const hashNesne = (dizi) => {
  const o = {};
  for (let i = 0; i < (dizi || []).length; i += 2) o[dizi[i]] = dizi[i + 1];
  return o;
};
/** Testler için: bellek deposunu boşaltır */
export function bellegiSifirla() { bellek.v.clear(); bellek.son.clear(); }
