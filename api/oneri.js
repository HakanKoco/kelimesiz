// POST /api/oneri { kartlar: ["yorgun", ...] } → sıradaki resim için öneriler.
// Kurallar en fazla 12 aday seçer; Jev bunları olasılığa göre sıralar. Aynı dizi her zaman aynı öneriyi alır
// (önbellek). Jev'e ulaşılamazsa kural sırası döner.
import { withApi, hata } from "../lib/http.js";
import { jeveSor } from "../lib/jev.js";
import { onbellekOku, onbellegeYaz } from "../lib/veri.js";
import { oneriSorusu, onerileriOku } from "../public/shared/cumle.js";
import { KART } from "../public/shared/kartlar.js";

export default withApi(async (body) => {
  const ids = Array.isArray(body.kartlar) ? body.kartlar : [];
  if (ids.length > 12 || ids.some((id) => typeof id !== "string" || !KART[id])) throw hata("Resim listesi geçersiz.");
  const onceki = await onbellekOku("o", ids);
  if (onceki) return { ...onceki, onbellek: true };
  const { adaylar, sorular } = oneriSorusu(ids);
  const j = await jeveSor({ secilenler: ids.map((id) => KART[id].ad) }, sorular);
  const sonuc = { ...onerileriOku(adaylar, j.cevaplar.sonraki), model: j.model || null, uyari: j.uyari || null };
  if (sonuc.kaynak === "jev") await onbellegeYaz("o", ids, sonuc);
  return sonuc;
}, { rota: "oneri" });
