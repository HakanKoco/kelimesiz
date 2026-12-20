// POST /api/kota { cihaz } → bu cihazın bugünkü kotası
import { withApi, cihazOzeti } from "../lib/http.js";
import { kotaOku } from "../lib/veri.js";
import { BAGIS_TUTARLARI } from "../public/shared/kota.js";

export default withApi(async (body) => {
  const { kota } = await kotaOku(cihazOzeti(body.cihaz));
  return { kota, bagisTutarlari: BAGIS_TUTARLARI };
}, { rota: "kota" });
