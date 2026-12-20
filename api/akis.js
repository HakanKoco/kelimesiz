// POST /api/akis { cihaz?, sira: "one" | "yeni" } → paylaşımlar (cihaz bilgisi yok) + fırça sayıları.
// "one": son 24 saatin en çok fırça alanları üstte; "yeni": en yeni 60. Cihaz verilirse o cihazın fırçaları işaretlenir.
import { withApi, cihazOzeti } from "../lib/http.js";
import { akisOku } from "../lib/veri.js";

export default withApi(async (body) => {
  const sira = body.sira === "one" ? "one" : "yeni";
  const ozet = body.cihaz != null ? cihazOzeti(body.cihaz) : null;
  return { sira, paylasimlar: await akisOku({ sira, ozet }) };
}, { rota: "akis" });
