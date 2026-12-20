// GET /api/akis → son 60 paylaşım (cihaz bilgisi yok)
import { withApi } from "../lib/http.js";
import { akisOku } from "../lib/veri.js";

export default withApi(async () => ({ paylasimlar: await akisOku(60) }), { rota: "akis", method: "GET" });
