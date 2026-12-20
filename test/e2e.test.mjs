// Uçtan uca (tarayıcıda, sahte Jev ile): kart seç → Jev'in önerisi → paylaş → akış; kota aşımında göstermelik bağış;
// yönetici girişi ve bakiye; dar ekran. Ekran görüntüleri docs/ekran/ altına yazılır (README için).
// Çalıştırma: npm run test:e2e   (Playwright gerekir; yolu PW_PATH ile verilebilir)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { startJev } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "docs/ekran");
fs.mkdirSync(out, { recursive: true });
Object.assign(process.env, { JEV_URL: "http://127.0.0.1:8892/v1/systemone", JEV_API_KEY: "test-jev", JEV_MODEL: "mock-jev", ADMIN_SIFRE: "e2e-sifre-12345" });
const jev = await startJev(8892);
const web = await startDevServer(3092);
const B = "http://127.0.0.1:3092";
const browser = await chromium.launch();
const errors = [];
const oneriSayisi = (p) => p.evaluate(() => Number(document.body.dataset.oneri || 0));
async function oneriBekle(p, eylem) {
  const n0 = await oneriSayisi(p);
  await eylem();
  await p.waitForFunction((n) => Number(document.body.dataset.oneri || 0) > n, n0, { timeout: 10000 });
}
let n = 0;
const t = async (ad, fn) => { await fn(); n++; console.log(`  ✓ ${ad}`); };

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text())); // 401/429 yanıtları beklenen
  await p.goto(B, { waitUntil: "networkidle" });

  await t("açılış: kategoriler, kartlar, kota, boş akış, Jev'in ilk önerisi", async () => {
    assert.equal(await p.locator("#sekmeler [role=tab]").count(), 7);
    assert.ok((await p.locator("#izgara .kart").count()) >= 8);
    assert.match(await p.textContent("#kota"), /3 \/ 3.*5/s);
    assert.match(await p.textContent("#akisListe"), /İlk sen anlat/);
    await p.waitForFunction(() => document.querySelectorAll("#oneriListe .kart").length === 4);
    assert.match(await p.textContent("#oneriKaynak"), /olasılığa göre/);
    assert.ok(await p.locator("#paylas").isDisabled());
    // tüm semboller yüklendi mi
    const kirik = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src));
    assert.deepEqual(kirik, []);
  });

  await t("kart seçimi: şerit, sayaç, Jev'in önerisinden kart ekleme, şeritten çıkarma", async () => {
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="yorgun"]'));
    assert.equal(await p.locator("#seritKartlar .kart").count(), 1);
    assert.match(await p.textContent("#resimSayac"), /1 \/ 5/);
    const oneri = p.locator("#oneriListe .kart").first();
    const ad = (await oneri.getAttribute("aria-label")).split(",")[0];
    assert.match(await oneri.getAttribute("aria-label"), /Jev %\d+/);
    await oneriBekle(p, () => oneri.click());
    assert.equal(await p.locator("#seritKartlar .kart").nth(1).getAttribute("aria-label"), `${ad}, şeritten çıkar`);
    await oneriBekle(p, () => p.locator("#seritKartlar .kart").nth(1).click());
    assert.equal(await p.locator("#seritKartlar .kart").count(), 1);
    await p.click('#sekmeler [role=tab]:has-text("Yerler")');
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="iş yeri"]'));
    await p.click('#sekmeler [role=tab]:has-text("Şeyler")');
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="kahve"]'));
    await p.screenshot({ path: path.join(out, "1-secim.png") });
  });

  await t("paylaş: Jev anlamları seçer, cümle akışın başına gelir, kota düşer", async () => {
    await p.click("#paylas");
    await p.waitForSelector("#akisListe .gonderi");
    const g = p.locator("#akisListe .gonderi").first();
    assert.equal(await g.locator(".gonderi-kartlar > li").count(), 3);
    assert.match(await g.locator(".yorum").textContent(), /^Yorgun|^Yoruldum|^Uykum|^Çok|^İş|^Kahve|^[A-ZÇĞİÖŞÜ]/);
    assert.match(await g.locator(".anlam").first().textContent(), /%\d+/);
    assert.match(await g.locator(".gonderi-alt").textContent(), /Jev ortalama %\d+ emin/);
    assert.equal(await p.locator("#seritKartlar .kart").count(), 0);
    assert.match(await p.textContent("#kota"), /2 \/ 3/);
    await p.screenshot({ path: path.join(out, "2-paylasim.png") });
  });

  await t("resim sınırı: 6. resim bağış penceresini açar; göstermelik bağış kotayı genişletir", async () => {
    await p.click('#sekmeler [role=tab]:has-text("Duygular")');
    const kartlar = p.locator("#izgara .kart");
    for (let i = 0; i < 5; i++) await kartlar.nth(i).click();
    assert.equal(await p.locator("#seritKartlar .kart").count(), 5);
    await kartlar.nth(5).click();
    await p.waitForSelector("#bagisPenceresi[open]");
    assert.match(await p.textContent("#bagisNeden"), /en fazla 5 resim/);
    assert.match(await p.textContent("#bagisPenceresi"), /gerçek ödeme alınmaz/i);
    assert.equal(await p.locator("#bagisPenceresi input").count(), 0, "kart/ödeme alanı yok");
    assert.ok(await p.locator("#bagisYap").isDisabled());
    await p.click('#tutarlar .tutar:has-text("50 TL")');
    assert.equal(await p.getAttribute('#tutarlar .tutar:has-text("50 TL")', "aria-pressed"), "true");
    await p.screenshot({ path: path.join(out, "3-bagis.png") });
    await p.click("#bagisYap");
    await p.waitForFunction(() => /gerçek ödeme alınmadı/.test(document.querySelector("#bagisDurum").textContent));
    await p.waitForSelector("#bagisPenceresi:not([open])", { state: "attached", timeout: 5000 });
    assert.match(await p.textContent("#kota"), /5 \/ 6.*8/s);
    await kartlar.nth(5).click();
    assert.equal(await p.locator("#seritKartlar .kart").count(), 6);
    await p.click("#temizle");
  });

  await t("mesaj okuması ve fırça: Jev göndermeyi okur; en çok fırça alan öne çıkar", async () => {
    jev.ayarla = (body, c) => { if (c.answers.tur && body.state.resimler?.includes("koyun")) c.answers.tur = { type: "choice", choice: "mesaj", confidence: 0.7, probabilities: { gunluk: 0.3, mesaj: 0.7 } }; };
    await p.click('#sekmeler [role=tab]:has-text("Kişiler")');
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="koyun"]'));
    await p.click('#sekmeler [role=tab]:has-text("Şeyler")');
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="gazete"]'));
    await oneriBekle(p, () => p.click('#izgara .kart[aria-label="terazi"]'));
    await p.click("#paylas");
    await p.waitForSelector('#akisListe .gonderi[data-tur="mesaj"]');
    jev.ayarla = null;
    const m = p.locator('#akisListe .gonderi[data-tur="mesaj"]').first();
    assert.match(await m.locator(".yorum").textContent(), /^Bir mesaj gibi okunuyor: .+ ve (adalet|adaletsizlik)\.$/);
    assert.match(await m.locator(".gonderi-alt").textContent(), /%30 gündelik okuma da olabilir/);
    assert.ok(!/Dilan|Polat/i.test(await p.textContent("#akisListe")), "kişi adı yok");

    // fırça: ver, geri al, yeniden ver (ilk paylaşıma)
    const ilk = p.locator('#akisListe .gonderi[data-tur="gunluk"]').first();
    const firca = ilk.locator(".firca");
    assert.equal(await firca.getAttribute("aria-pressed"), "false");
    await firca.click();
    await p.waitForFunction(() => document.querySelector('#akisListe .gonderi[data-tur="gunluk"] .firca').getAttribute("aria-pressed") === "true");
    assert.equal((await firca.textContent()).trim(), "1");
    await firca.click();
    await p.waitForFunction(() => document.querySelector('#akisListe .gonderi[data-tur="gunluk"] .firca').getAttribute("aria-pressed") === "false");
    assert.equal((await firca.textContent()).trim(), "0");
    await firca.click();
    await p.waitForFunction(() => document.querySelector('#akisListe .gonderi[data-tur="gunluk"] .firca').getAttribute("aria-pressed") === "true");

    // öne çıkanlar: fırçalı gündelik paylaşım, daha yeni olan mesajın üstünde; en yeni sekmesinde mesaj üstte
    await p.click("#yenile");
    await p.waitForFunction(() => document.querySelector("#akisListe .gonderi")?.dataset.tur === "gunluk");
    assert.equal(await p.locator("#akisListe .gonderi").first().locator(".firca").getAttribute("aria-pressed"), "true", "sayfa yenilense de fırçam görünür");
    await p.screenshot({ path: path.join(out, "6-mesaj-firca.png") });
    await p.click("#siraYeni");
    await p.waitForFunction(() => document.querySelector("#akisListe .gonderi")?.dataset.tur === "mesaj");
    assert.match(await p.textContent("#siraNot"), /en son/);
    await p.click("#siraOne");
    await p.waitForFunction(() => document.querySelector("#akisListe .gonderi")?.dataset.tur === "gunluk");
  });

  await t("paylaşım hakkı bitince bağış penceresi açılır", async () => {
    const C = "dddddddd-bbbb-4ccc-8ddd-eeeeeeeeeeee";
    const ctx2 = await browser.newContext(); // ayrı bağlam: localStorage'daki cihaz kimliği ilk sayfayla karışmasın
    const p2 = await ctx2.newPage();
    await p2.addInitScript((c) => localStorage.setItem("kelimesiz-cihaz", c), C);
    for (const k of ["mutlu", "uzgun", "sakin"]) await fetch(`${B}/api/paylas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz: C, kartlar: [k] }) });
    await p2.goto(B, { waitUntil: "networkidle" });
    assert.match(await p2.textContent("#kota"), /0 \/ 3/);
    await p2.click("#izgara .kart >> nth=0");
    await p2.waitForSelector("#bagisPenceresi[open]");
    assert.match(await p2.textContent("#bagisNeden"), /3 paylaşım hakkını kullandın/);
    await ctx2.close();
  });

  await t("yönetici: yanlış şifre hata verir; doğru şifreyle sağda göstermelik bakiye, ayarlar, silme", async () => {
    await p.reload({ waitUntil: "networkidle" });
    assert.ok(await p.locator("#yonetici").isHidden(), "ziyaretçi bakiyeyi görmez");
    assert.ok(!(await p.textContent("body")).includes("50 TL"), "sayfada bakiye yok");
    await p.click("#yoneticiGiris");
    await p.fill("#sifre", "yanlis-sifre");
    await p.click('#girisFormu button[type=submit]');
    await p.waitForFunction(() => /Şifre yanlış/.test(document.querySelector("#girisDurum").textContent));
    await p.fill("#sifre", "e2e-sifre-12345");
    await p.click('#girisFormu button[type=submit]');
    await p.waitForSelector("#yonetici:not([hidden])");
    assert.match(await p.textContent("#bakiye"), /^50 TL$/);
    assert.match(await p.textContent("#yonetici"), /Kalıcı depo bağlı değil/);
    assert.ok(await p.locator("#duzen.yonetici-acik").count());
    await p.waitForSelector("#akisListe .sil");
    await p.screenshot({ path: path.join(out, "4-yonetici.png") });
    await p.fill("#ayar-gunlukPaylasim", "7");
    await p.click(".ayar-kaydet");
    await p.waitForFunction(() => document.querySelector("#ayarDurum")?.textContent === "Kaydedildi.");
    await p.waitForFunction(() => /\/ 10/.test(document.querySelector("#kota").textContent));
    const once = await p.locator("#akisListe .gonderi").count();
    await p.locator("#akisListe .sil").first().click();
    await p.waitForFunction((n) => document.querySelectorAll("#akisListe .gonderi").length === n - 1, once);
    await p.reload({ waitUntil: "networkidle" });
    await p.waitForSelector("#yonetici:not([hidden])", { timeout: 5000 });
    await p.click("#cikis");
    await p.waitForSelector("#yonetici[hidden]", { state: "attached" });
    assert.equal(await p.locator("#akisListe .sil").count(), 0);
  });

  await t("dar ekran (390 px): yatay taşma yok, şerit ve akış görünür", async () => {
    const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    m.on("pageerror", (e) => errors.push(e.message));
    await m.goto(B, { waitUntil: "networkidle" });
    await m.click("#izgara .kart >> nth=0");
    await m.click("#izgara .kart >> nth=3");
    const tasma = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(tasma <= 0, `yatay taşma ${tasma}px`);
    await m.screenshot({ path: path.join(out, "5-mobil.png"), fullPage: true });
    await m.close();
  });

  await t("Neden kelimesiz bölümü: ders projesi, gerçek ödeme yok, üretken model yok, lisanslar", async () => {
    const metin = await p.textContent("#neden");
    assert.match(metin, /ders projesi/i);
    assert.match(metin, /gerçek ödeme alınmaz/i);
    assert.match(metin, /üretken/i);
    assert.match(metin, /OpenMoji/);
    assert.match(metin, /CC BY-SA 4\.0/);
  });

  assert.deepEqual(errors, [], "tarayıcı hatası");
  console.log(`e2e: ${n} test geçti`);
} finally {
  await browser.close();
  web.close();
  jev.close();
}
