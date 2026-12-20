// Jev (System One) erişimi. Anahtar yalnızca sunucudaki ortam değişkenindedir, tarayıcıya gitmez.
// Bu projede üretken model YOKTUR: Jev'e ulaşılamazsa yedek bir model denenmez; kararları sabit kurallar verir
// ve cevapta bunun nedeni yazılır.
import { askJev, JevError } from "./jev-client.js";

const env = (k, d = "") => (process.env[k] ?? d).trim();

export function jevAyarlari() {
  return {
    provider: env("JEV_PROVIDER", "typesafe"),
    url: env("JEV_URL", "https://api.typesafe.ai/v1/systemone"),
    model: env("JEV_MODEL", "jev-latest"),
    apiKey: env("JEV_API_KEY"),
  };
}
export const jevVar = () => Boolean(jevAyarlari().apiKey);

const BAGLAM =
  "Kelimesiz adlı sitede insanlar bugünlerini kelime kullanmadan, yalnızca resimli kartlarla anlatıyor. " +
  "Resimli kartlar, konuşamayan insanların kullandığı iletişim panolarındaki gibidir. YALNIZCA verilen seçeneklerden birini seç.";

/**
 * Soruları Jev'e sorar. Soru yoksa istek atılmaz.
 * @returns {Promise<{ cevaplar: object, kaynak: "jev"|"kural"|"yok", model?: string, uyari?: string }>}
 */
export async function jeveSor(durum, sorular) {
  if (!Object.keys(sorular).length) return { cevaplar: {}, kaynak: "yok" };
  if (!jevVar()) return { cevaplar: {}, kaynak: "kural", uyari: "Jev anahtarı ayarlanmamış; kurallar kullanıldı." };
  try {
    const r = await askJev(jevAyarlari(), { baglam: BAGLAM, ...durum }, sorular, { timeoutMs: Number(env("JEV_TIMEOUT_MS", "12000")) || 12000 });
    return { cevaplar: r.answers || {}, kaynak: "jev", model: r.model };
  } catch (e) {
    if (!(e instanceof JevError)) throw e;
    console.error(`[jev] ${e.message}`);
    return { cevaplar: {}, kaynak: "kural", uyari: `Jev şu an cevap veremedi (${e.message}); kurallar kullanıldı.` };
  }
}
