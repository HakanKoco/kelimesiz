// POST /api/paylas { cihaz, kartlar } → paylaşımı kaydeder.
//  1. Kota: bugünkü paylaşım hakkı ve paylaşım başına resim sınırı (göstermelik bağışla genişler).
//  2. Jev her resmin bu paylaşımdaki anlamını sabit anlamlar arasından seçer (olasılıklarıyla).
//  3. Cümleyi kod kurar (public/shared/cumle.js). Model metin yazmaz. Jev'e ulaşılamazsa anlamları kurallar seçer.
import { withApi, hata, cihazOzeti } from "../lib/http.js";
import { jeveSor } from "../lib/jev.js";
import { kotaOku, paylasimKaydet, onbellekOku, onbellegeYaz, yeniKimlik } from "../lib/veri.js";
import { kartlariDogrula, anlamSorulari, anlamlariSec, cumleKur, ortalamaGuven } from "../public/shared/cumle.js";
import { KART } from "../public/shared/kartlar.js";

export default withApi(async (body) => {
  const ozet = cihazOzeti(body.cihaz);
  const { kota } = await kotaOku(ozet);
  if (kota.kalan <= 0) throw hata(`Bugünkü ${kota.paylasimHakki} paylaşım hakkını kullandın.`, 429, { kota });
  const d = kartlariDogrula(body.kartlar, kota.resimSiniri);
  if (d.hata) throw hata(d.hata, d.kota ? 429 : 400, d.kota ? { kota } : {});
  const ids = d.ids;

  let yorum = await onbellekOku("a", ids);
  if (!yorum) {
    const j = await jeveSor({ resimler: ids.map((id) => KART[id].ad) }, anlamSorulari(ids));
    const secimler = anlamlariSec(ids, j.cevaplar);
    yorum = { secimler, cumle: cumleKur(secimler), guven: ortalamaGuven(secimler), kaynak: j.kaynak === "yok" ? "kural" : j.kaynak, model: j.model || null, uyari: j.uyari || null };
    if (yorum.kaynak === "jev") await onbellegeYaz("a", ids, yorum);
  }
  const paylasim = { id: yeniKimlik(), zaman: Date.now(), kartlar: ids, secimler: yorum.secimler, cumle: yorum.cumle, guven: yorum.guven, kaynak: yorum.kaynak, model: yorum.model };
  if (!(await paylasimKaydet(ozet, paylasim, kota.paylasimHakki))) throw hata("Bugünkü paylaşım hakkını kullandın.", 429, { kota });
  return { paylasim, uyari: yorum.uyari, kota: (await kotaOku(ozet)).kota };
}, { rota: "paylas" });
