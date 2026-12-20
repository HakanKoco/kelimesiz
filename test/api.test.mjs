// API testleri: sahte Jev ve bellek deposuyla. Kota, göstermelik bağış, Jev'in anlamları ve önerileri,
// Jev yokken kurallar, önbellek (aynı girdi aynı sonuç), yönetici girişi ve ayarlar.
import assert from "node:assert/strict";
import { startJev } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";
import { bellegiSifirla } from "../lib/depo.js";

const jev = await startJev(8891);
const web = await startDevServer(3091);
const B = "http://127.0.0.1:3091";
const env = (o) => { for (const [k, v] of Object.entries(o)) { if (v == null) delete process.env[k]; else process.env[k] = v; } };
env({ JEV_URL: "http://127.0.0.1:8891/v1/systemone", JEV_API_KEY: "test-jev", JEV_MODEL: "mock-jev", ADMIN_SIFRE: "dogru-sifre-123", KV_REST_API_URL: null, UPSTASH_REDIS_REST_URL: null });

const post = async (yol, body, headers = {}) => {
  const r = await fetch(B + yol, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json(), cerez: r.headers.get("set-cookie") };
};
const C1 = "11111111-2222-4333-8444-555555555555";
const C2 = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
let n = 0;
const t = async (ad, fn) => { await fn(); n++; console.log(`  ✓ ${ad}`); };

try {
  bellegiSifirla();
  await t("kota: varsayılan 3 paylaşım, 5 resim", async () => {
    const r = await post("/api/kota", { cihaz: C1 });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.kota, { paylasimHakki: 3, kullanilan: 0, kalan: 3, resimSiniri: 5, bagisSayisi: 0 });
    assert.equal((await post("/api/kota", { cihaz: "kötü" })).status, 400);
  });

  await t("paylaşım: Jev her resmin anlamını sabit seçeneklerden seçer, cümleyi kod kurar", async () => {
    jev.requests = [];
    const r = await post("/api/paylas", { cihaz: C1, kartlar: ["sabah", "yorgun", "is", "kahve"] });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const p = r.json.paylasim;
    assert.equal(p.kaynak, "jev");
    assert.equal(jev.requests.length, 1, "tek istek");
    assert.deepEqual(Object.keys(jev.requests[0].questions), ["a_0", "a_1", "a_2", "a_3"]);
    for (const q of Object.values(jev.requests[0].questions)) assert.equal(q.type, "choice");
    assert.equal(p.secimler.length, 4);
    assert.ok(p.secimler.every((s) => s.kaynak === "jev" && typeof s.olasilik === "number"));
    assert.match(p.cumle, /^Sabah .+\.$/);
    assert.ok(!("cihaz" in p), "paylaşımda cihaz bilgisi yok");
    assert.equal(r.json.kota.kalan, 2);
  });

  await t("aynı resimler aynı yorumu alır; ikinci kez Jev'e sorulmaz (önbellek)", async () => {
    jev.requests = [];
    const a = await post("/api/paylas", { cihaz: C2, kartlar: ["sabah", "yorgun", "is", "kahve"] });
    assert.equal(jev.requests.length, 0);
    const akis = await (await fetch(`${B}/api/akis`)).json();
    const ilk = akis.paylasimlar.find((x) => x.id !== a.json.paylasim.id);
    assert.equal(a.json.paylasim.cumle, ilk.cumle);
  });

  await t("resim sınırı ve paylaşım hakkı aşılınca 429 + kota", async () => {
    const r = await post("/api/paylas", { cihaz: C1, kartlar: ["mutlu", "ev", "kahve", "cay", "tatli", "film"] });
    assert.equal(r.status, 429);
    assert.match(r.json.error, /en fazla 5 resim/);
    assert.equal(r.json.kota.resimSiniri, 5);
    await post("/api/paylas", { cihaz: C1, kartlar: ["mutlu"] });
    await post("/api/paylas", { cihaz: C1, kartlar: ["uzgun"] });
    const s = await post("/api/paylas", { cihaz: C1, kartlar: ["sakin"] });
    assert.equal(s.status, 429);
    assert.match(s.json.error, /3 paylaşım hakkını kullandın/);
    assert.equal(s.json.kota.kalan, 0);
  });

  await t("göstermelik bağış: yalnızca geçerli tutar; kota genişler; ödeme bilgisi yok", async () => {
    assert.equal((await post("/api/bagis", { cihaz: C1, tutar: 7 })).status, 400);
    const r = await post("/api/bagis", { cihaz: C1, tutar: 50 });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.kota, { paylasimHakki: 6, kullanilan: 3, kalan: 3, resimSiniri: 8, bagisSayisi: 1 });
    assert.match(r.json.mesaj, /gerçek ödeme alınmadı/);
    const p = await post("/api/paylas", { cihaz: C1, kartlar: ["mutlu", "ev", "kahve", "cay", "tatli", "film"] });
    assert.equal(p.status, 200, "bağıştan sonra 6 resim olur");
  });

  await t("öneri: kural adayları arasından Jev'in olasılık sırası; önbellek", async () => {
    jev.requests = [];
    const r = await post("/api/oneri", { kartlar: ["yorgun"] });
    assert.equal(r.json.kaynak, "jev");
    assert.equal(r.json.oneriler.length, 4);
    assert.ok(r.json.oneriler.every((o) => typeof o.olasilik === "number"));
    assert.equal(jev.requests.length, 1);
    const r2 = await post("/api/oneri", { kartlar: ["yorgun"] });
    assert.deepEqual(r2.json.oneriler, r.json.oneriler);
    assert.equal(jev.requests.length, 1, "aynı dizi ikinci kez sorulmaz");
    assert.equal((await post("/api/oneri", { kartlar: ["uydurma"] })).status, 400);
  });

  await t("Jev'e ulaşılamazsa kurallar ve uyarı; üretken yedek yok", async () => {
    jev.mode = "down";
    const r = await post("/api/paylas", { cihaz: C2, kartlar: ["uzgun", "aile", "telefon"] });
    assert.equal(r.status, 200);
    assert.equal(r.json.paylasim.kaynak, "kural");
    assert.match(r.json.uyari, /kurallar kullanıldı/);
    assert.ok(r.json.paylasim.secimler.every((s) => s.kaynak !== "jev"));
    const o = await post("/api/oneri", { kartlar: ["uzgun", "aile"] });
    assert.equal(o.json.kaynak, "kural");
    jev.mode = "ok";
    env({ JEV_API_KEY: "" });
    const k = await post("/api/paylas", { cihaz: C2, kartlar: ["sakin", "deniz"] });
    assert.equal(k.json.paylasim.kaynak, "kural");
    env({ JEV_API_KEY: "test-jev" });
  });

  await t("yönetici: yanlış şifre 401; doğru şifreyle çerez; bakiye ve ayarlar; silme", async () => {
    assert.equal((await post("/api/yonetici", { islem: "durum" })).status, 401);
    assert.equal((await post("/api/yonetici", { islem: "oturum" })).json.yonetici, false);
    assert.equal((await post("/api/yonetici", { islem: "giris", sifre: "yanlis-sifre" })).status, 401);
    const g = await post("/api/yonetici", { islem: "giris", sifre: "dogru-sifre-123" });
    assert.equal(g.status, 200);
    assert.match(g.cerez, /kz_yonetici=\d+\.[0-9a-f]{64}; HttpOnly; SameSite=Strict/);
    const cookie = g.cerez.split(";")[0];
    const d = await post("/api/yonetici", { islem: "durum" }, { cookie });
    assert.equal(d.json.bakiye, 50);
    assert.equal(d.json.bagisSayisi, 1);
    assert.equal(d.json.kaliciDepo, false);
    assert.equal(d.json.sonBagislar[0].tutar, 50);
    assert.ok(d.json.jev >= 2 && d.json.kural >= 2);
    const a = await post("/api/yonetici", { islem: "ayar", ayarlar: { gunlukPaylasim: 10, resimSiniri: 7 } }, { cookie });
    assert.equal(a.json.ayarlar.gunlukPaylasim, 10);
    assert.equal((await post("/api/yonetici", { islem: "ayar", ayarlar: { resimSiniri: 99 } }, { cookie })).status, 400);
    assert.equal((await post("/api/kota", { cihaz: "cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee" })).json.kota.resimSiniri, 7);
    const akis = await (await fetch(`${B}/api/akis`)).json();
    const id = akis.paylasimlar[0].id;
    assert.equal((await post("/api/yonetici", { islem: "sil", id })).status, 401, "çerezsiz silinemez");
    assert.equal((await post("/api/yonetici", { islem: "sil", id }, { cookie })).json.silinen, 1);
    const sahte = `${Math.floor(Date.now() / 1000) + 999}.${"0".repeat(64)}`;
    assert.equal((await post("/api/yonetici", { islem: "durum" }, { cookie: `kz_yonetici=${sahte}` })).status, 401, "sahte çerez");
    env({ ADMIN_SIFRE: "baska-bir-sifre-9" });
    assert.equal((await post("/api/yonetici", { islem: "durum" }, { cookie })).status, 401, "şifre değişince oturum düşer");
    env({ ADMIN_SIFRE: "" });
    assert.match((await post("/api/yonetici", { islem: "giris", sifre: "dogru-sifre-123" })).json.error, /ADMIN_SIFRE/);
  });

  await t("yöntem ve gövde sınırları", async () => {
    assert.equal((await fetch(`${B}/api/paylas`)).status, 405);
    assert.equal((await fetch(`${B}/api/akis`, { method: "POST", body: "{}" })).status, 405);
    assert.equal((await post("/api/paylas", { cihaz: C2, kartlar: Array(5000).fill("mutlu") })).status, 413);
  });
  console.log(`api: ${n} test geçti`);
} finally {
  web.close();
  jev.close();
}
