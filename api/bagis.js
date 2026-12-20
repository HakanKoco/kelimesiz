// POST /api/bagis { cihaz, tutar } → GÖSTERMELİK bağış. Gerçek ödeme alınmaz, kart bilgisi istenmez;
// yalnızca bu cihazın bugünkü kotası genişler ve tutar admin panelindeki bakiyeye yazılır.
import { withApi, hata, cihazOzeti } from "../lib/http.js";
import { bagisKaydet, kotaOku } from "../lib/veri.js";
import { BAGIS_TUTARLARI } from "../public/shared/kota.js";

export default withApi(async (body) => {
  const ozet = cihazOzeti(body.cihaz);
  const tutar = Number(body.tutar);
  if (!BAGIS_TUTARLARI.includes(tutar)) throw hata("Geçersiz tutar.");
  await bagisKaydet(ozet, tutar);
  const { kota, ayarlar } = await kotaOku(ozet);
  return { kota, mesaj: `Teşekkürler! Bugün için +${ayarlar.bagisEkPaylasim} paylaşım ve paylaşım başına +${ayarlar.bagisEkResim} resim hakkın oldu. (Göstermelik: gerçek ödeme alınmadı.)` };
}, { rota: "bagis" });
