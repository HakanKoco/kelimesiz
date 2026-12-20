// POST /api/firca { cihaz, id } → fırça (beğeni) ver ya da geri al. Cihaz başına paylaşım başına bir fırça.
// Fırça Jev'e sorulmaz ve kotadan düşmez; yalnızca sayılır.
import { withApi, hata, cihazOzeti } from "../lib/http.js";
import { fircaDegistir } from "../lib/veri.js";

export default withApi(async (body) => {
  const sonuc = await fircaDegistir(body.id, cihazOzeti(body.cihaz));
  if (!sonuc) throw hata("Paylaşım bulunamadı.", 404);
  return sonuc;
}, { rota: "firca" });
