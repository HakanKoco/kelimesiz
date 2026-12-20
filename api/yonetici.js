// POST /api/yonetici { islem: "giris" | "cikis" | "oturum" | "durum" | "ayar" | "sil", ... }
// Yalnızca yönetici çereziyle (giriş hariç). Şifre sunucudaki ADMIN_SIFRE ortam değişkenindedir.
import { withApi, hata } from "../lib/http.js";
import { sifreDogru, oturumAc, oturumKapat, yoneticiMi, yoneticiAcik } from "../lib/yonetici.js";
import { yoneticiOzeti, ayarlariOku, ayarlariYaz, paylasimSil } from "../lib/veri.js";
import { ayarlariDogrula } from "../public/shared/kota.js";
import { jevVar } from "../lib/jev.js";

export default withApi(async (body, req, res) => {
  const islem = body.islem;
  if (islem === "giris") {
    if (!sifreDogru(body.sifre)) throw hata("Şifre yanlış.", 401);
    oturumAc(req, res);
    return { tamam: true };
  }
  if (islem === "cikis") { oturumKapat(req, res); return { tamam: true }; }
  if (islem === "oturum") return { yonetici: yoneticiMi(req) };
  if (!yoneticiMi(req)) throw hata(yoneticiAcik() ? "Yönetici girişi gerekli." : "Yönetici paneli kapalı.", 401);
  if (islem === "durum") return { ...(await yoneticiOzeti()), jevAyarli: jevVar() };
  if (islem === "ayar") {
    const yeni = ayarlariDogrula(body.ayarlar || {}, await ayarlariOku());
    await ayarlariYaz(yeni);
    return { ayarlar: yeni };
  }
  if (islem === "sil") return { silinen: await paylasimSil(body.id) };
  throw hata("Bilinmeyen işlem.");
}, { rota: "yonetici" });
