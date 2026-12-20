// Yönetici girişi: şifre yalnızca sunucudaki ADMIN_SIFRE ortam değişkenindedir. Girişte HttpOnly bir çerez verilir
// (8 saat). Çerez, şifreden türetilen anahtarla imzalanır; şifre değişince bütün oturumlar geçersiz olur.
import crypto from "node:crypto";
import { cerezler, hata } from "./http.js";

const CEREZ = "kz_yonetici";
const SURE_SN = 8 * 3600;
const sifre = () => (process.env.ADMIN_SIFRE || "").trim();
export const yoneticiAcik = () => sifre().length >= 8;

const ozet = (s) => crypto.createHash("sha256").update(String(s)).digest();
const anahtar = () => crypto.createHash("sha256").update(`kelimesiz-yonetici:${sifre()}`).digest();
const imza = (bitis) => crypto.createHmac("sha256", anahtar()).update(String(bitis)).digest("hex");

export function sifreDogru(girilen) {
  if (!yoneticiAcik()) throw hata("Yönetici paneli kapalı: sunucuda ADMIN_SIFRE ayarlanmamış (en az 8 karakter).", 503);
  return typeof girilen === "string" && crypto.timingSafeEqual(ozet(girilen), ozet(sifre()));
}

function cerezYaz(req, res, deger, maxAge) {
  const guvenli = String(req.headers["x-forwarded-proto"] || "").includes("https") ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${CEREZ}=${deger}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${guvenli}`);
}
export function oturumAc(req, res) {
  const bitis = Math.floor(Date.now() / 1000) + SURE_SN;
  cerezYaz(req, res, `${bitis}.${imza(bitis)}`, SURE_SN);
}
export function oturumKapat(req, res) {
  cerezYaz(req, res, "", 0);
}
export function yoneticiMi(req) {
  if (!yoneticiAcik()) return false;
  const c = cerezler(req)[CEREZ];
  if (!c) return false;
  const [bitis, im] = c.split(".");
  if (!bitis || !im || Number(bitis) < Date.now() / 1000) return false;
  const beklenen = imza(bitis);
  return im.length === beklenen.length && crypto.timingSafeEqual(Buffer.from(im), Buffer.from(beklenen));
}
