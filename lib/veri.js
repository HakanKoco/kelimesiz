// Kelimesiz'in verisi: ayarlar, günlük kota sayaçları, paylaşımlar, göstermelik bağışlar, sayaçlar.
// Paylaşımlarda cihaz bilgisi tutulmaz; kota sayaçları cihaz kimliğinin özetiyle tutulur ve 3 gün sonra silinir.
import crypto from "node:crypto";
import { calistir, komut, hashNesne, kalici } from "./depo.js";
import { VARSAYILAN_AYARLAR, kotaHesapla, bugun } from "../public/shared/kota.js";

const GUN_SN = 24 * 3600;

export async function ayarlariOku() {
  const h = hashNesne(await komut("HGETALL", "ayarlar"));
  const out = { ...VARSAYILAN_AYARLAR };
  for (const k of Object.keys(out)) if (h[k] != null && Number.isFinite(Number(h[k]))) out[k] = Number(h[k]);
  return out;
}
export async function ayarlariYaz(a) {
  await komut("HSET", "ayarlar", ...Object.entries(a).flat());
}

const gunAnahtari = (ozet, gun = bugun()) => `g:${gun}:${ozet}`;
export async function kotaOku(ozet) {
  const [ayarlar, h] = await Promise.all([ayarlariOku(), komut("HGETALL", gunAnahtari(ozet))]);
  return { ayarlar, kota: kotaHesapla(ayarlar, hashNesne(h)) };
}

/** Paylaşımı kaydeder, kotayı düşer. Kota sınırını yarışlara karşı sayaç arttıktan sonra yeniden kontrol eder. */
export async function paylasimKaydet(ozet, paylasim, hak) {
  const g = gunAnahtari(ozet);
  const [n] = await calistir(["HINCRBY", g, "paylasim", 1], ["EXPIRE", g, 3 * GUN_SN]);
  if (n > hak) {
    await komut("HINCRBY", g, "paylasim", -1);
    return false;
  }
  await calistir(
    ["SET", `p:${paylasim.id}`, JSON.stringify(paylasim)],
    ["LPUSH", "akis", paylasim.id],
    ["LTRIM", "akis", 0, 499],
    ["HINCRBY", "toplam", "paylasim", 1],
    ["HINCRBY", "toplam", paylasim.kaynak === "jev" ? "jev" : "kural", 1],
    ["HINCRBY", "toplam", paylasim.tur === "mesaj" ? "mesaj" : "gunluk", 1],
  );
  return true;
}

const kimlikGecerli = (id) => typeof id === "string" && /^[a-z0-9]{6,32}$/.test(id);

/**
 * Akış. sira "yeni": en yeni 60 paylaşım. sira "one": son 24 saatin paylaşımları, en çok fırça alan üstte
 * (eşitlikte yenisi). Her paylaşımda fırça sayısı; cihaz verildiyse o cihazın fırça verip vermediği.
 */
export async function akisOku({ sira = "yeni", ozet = null, adet = 60 } = {}) {
  const ids = await komut("LRANGE", "akis", 0, (sira === "one" ? 200 : adet) - 1);
  if (!ids?.length) return [];
  const sonuc = await calistir(
    ...ids.map((id) => ["GET", `p:${id}`]),
    ["HMGET", "fircalar", ...ids],
    ...(ozet ? ids.map((id) => ["SISMEMBER", `f:${id}`, ozet]) : []),
  );
  const sayilar = sonuc[ids.length] || [];
  let liste = ids
    .map((id, i) => (sonuc[i] ? { ...JSON.parse(sonuc[i]), firca: Math.max(0, Number(sayilar[i] || 0)), verdim: ozet ? Number(sonuc[ids.length + 1 + i]) === 1 : false } : null))
    .filter(Boolean);
  if (sira === "one") {
    const sinir = Date.now() - GUN_SN * 1000;
    liste = liste.filter((p) => p.zaman >= sinir).sort((a, b) => b.firca - a.firca || b.zaman - a.zaman);
  }
  return liste.slice(0, adet);
}

/** Fırça (beğeni): cihaz başına bir; ikinci kez basınca geri alınır. */
export async function fircaDegistir(id, ozet) {
  if (!kimlikGecerli(id) || !(await komut("EXISTS", `p:${id}`))) return null;
  const eklendi = Number(await komut("SADD", `f:${id}`, ozet)) === 1;
  if (!eklendi) await komut("SREM", `f:${id}`, ozet);
  const fark = eklendi ? 1 : -1;
  const [n] = await calistir(["HINCRBY", "fircalar", id, fark], ["HINCRBY", "toplam", "firca", fark]);
  return { id, firca: Math.max(0, Number(n)), verdim: eklendi };
}

export async function paylasimSil(id) {
  if (!kimlikGecerli(id)) return 0;
  const [n] = await calistir(["LREM", "akis", 0, id], ["DEL", `p:${id}`], ["DEL", `f:${id}`], ["HDEL", "fircalar", id]);
  return n;
}

/** Göstermelik bağış: gerçek para yok; yalnızca o günün kotasını genişletir ve admin bakiyesine yazılır */
export async function bagisKaydet(ozet, tutar) {
  const g = gunAnahtari(ozet);
  const kayit = { tutar, zaman: Date.now(), cihaz: ozet.slice(0, 6) };
  await calistir(
    ["HINCRBY", g, "bagis", 1],
    ["EXPIRE", g, 3 * GUN_SN],
    ["LPUSH", "bagislar", JSON.stringify(kayit)],
    ["LTRIM", "bagislar", 0, 999],
    ["HINCRBY", "toplam", "bakiye", tutar],
    ["HINCRBY", "toplam", "bagis", 1],
  );
}

export async function yoneticiOzeti() {
  const [toplam, bagislar, akisBoyu] = await calistir(["HGETALL", "toplam"], ["LRANGE", "bagislar", 0, 19], ["LLEN", "akis"]);
  const t = hashNesne(toplam);
  const n = (k) => Number(t[k] || 0);
  return {
    bakiye: n("bakiye"),
    bagisSayisi: n("bagis"),
    paylasimSayisi: n("paylasim"),
    akistaki: Number(akisBoyu || 0),
    jev: n("jev"),
    kural: n("kural"),
    mesaj: n("mesaj"),
    gunluk: n("gunluk"),
    firca: n("firca"),
    sonBagislar: (bagislar || []).map((x) => JSON.parse(x)),
    ayarlar: await ayarlariOku(),
    kaliciDepo: kalici(),
  };
}

// Aynı resim dizisi her zaman aynı cevabı alır (deterministik): Jev'in cevabı önbelleğe alınır.
const dizgiAnahtari = (on, ids) => `${on}:${crypto.createHash("sha1").update(ids.join(",")).digest("hex").slice(0, 24)}`;
export async function onbellekOku(on, ids) {
  const v = await komut("GET", dizgiAnahtari(on, ids));
  return v ? JSON.parse(v) : null;
}
export async function onbellegeYaz(on, ids, deger) {
  await komut("SET", dizgiAnahtari(on, ids), JSON.stringify(deger), "EX", 30 * GUN_SN);
}

export const yeniKimlik = () => crypto.randomBytes(8).toString("hex");
