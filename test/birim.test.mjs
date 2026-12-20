// Kelimesiz birim testleri: kart seti, cümle kuralları, Jev soruları ve cevap okuma, kota hesabı.
import assert from "node:assert/strict";
import fs from "node:fs";
import { KARTLAR, KART, KATEGORILER, sembolYolu } from "../public/shared/kartlar.js";
import { kartlariDogrula, anlamSorulari, anlamlariSec, cumleKur, ortalamaGuven, oneriAdaylari, oneriSorusu, onerileriOku, okumaSorulari, yorumKur, turKurali, mesajCumlesi, sembolikMi } from "../public/shared/cumle.js";
import { kotaHesapla, ayarlariDogrula, VARSAYILAN_AYARLAR, bugun } from "../public/shared/kota.js";

let n = 0;
const t = (ad, fn) => { fn(); n++; console.log(`  ✓ ${ad}`); };
const sec = (ids, anlamlar) => ids.map((id, i) => ({ kart: id, anlam: anlamlar?.[i] ?? KART[id].anlamlar[0].id }));

t("kart seti: benzersiz kimlik, sembol dosyası var, her kartın en az bir anlamı, önekin tek hâli", () => {
  assert.equal(new Set(KARTLAR.map((k) => k.id)).size, KARTLAR.length);
  assert.ok(KARTLAR.length >= 60);
  for (const k of KARTLAR) {
    assert.ok(KATEGORILER.some((c) => c.id === k.kat), `${k.id}: kategori`);
    assert.ok(fs.existsSync(new URL(`../public${sembolYolu(k)}`, import.meta.url)), `${k.id}: sembol`);
    assert.ok(k.anlamlar.length >= 1);
    assert.equal(new Set(k.anlamlar.map((a) => a.id)).size, k.anlamlar.length, `${k.id}: anlam kimlikleri benzersiz`);
    if (k.tur === "onek") assert.ok(k.tek, `${k.id}: tek hâli`);
  }
});

t("mesaj katmanı: genel temalar, kişi adı yok; tür sorusu yalnızca sembolik resim varsa", () => {
  const sembolik = KARTLAR.filter(sembolikMi).map((k) => k.id);
  for (const id of ["koyun", "su", "terazi", "zincir", "gazete", "dunya", "para", "kadin"]) assert.ok(sembolik.includes(id), id);
  for (const k of KARTLAR) {
    assert.ok(Array.isArray(k.mesajlar));
    assert.equal(new Set(k.mesajlar.map((x) => x.id)).size, k.mesajlar.length, `${k.id}: tema kimlikleri benzersiz`);
  }
  assert.equal(new Set(KARTLAR.map((k) => k.sembol)).size, KARTLAR.length, "her kartın kendi resmi var");
  assert.ok(!("tur" in okumaSorulari(["mutlu", "kahve"])), "sembolik yoksa tür sorulmaz");
  const q = okumaSorulari(["koyun", "ama", "gazete"]);
  assert.deepEqual(Object.keys(q), ["tur", "a_0", "a_2", "m_0", "m_2"]);
  assert.deepEqual(Object.keys(q.tur.criteria), ["gunluk", "mesaj"]);
  assert.deepEqual(Object.keys(q.m_0.criteria), ["sorgusuz", "suru"]);
});

t("okuma: kural yedeği, Jev'in tür kararı ve olasılıkları, mesaj cümlesi", () => {
  assert.equal(turKurali(["para", "kadin"]), "mesaj");
  assert.equal(turKurali(["koyun"]), "gunluk", "tek sembol gündelik kalır");
  assert.equal(turKurali(["ben", "yorgun", "is", "kahve", "mutlu"]), "gunluk");
  const k = yorumKur(["para", "kadin"]);
  assert.equal(k.tur, "mesaj");
  assert.equal(k.turKaynak, "kural");
  assert.equal(k.cumle, "Bir mesaj gibi okunuyor: haksız kazanç ve bir kadın.");
  assert.equal(yorumKur(["koyun"]).cumle, "Uyuyamadım, koyun saydım.");
  assert.equal(yorumKur(["mutlu", "kahve"]).turKaynak, "tek");
  const j = yorumKur(["koyun", "gazete", "sinirli", "kahve"], {
    tur: { type: "choice", value: "mesaj", probabilities: { gunluk: 0.35, mesaj: 0.65 } },
    m_0: { type: "choice", value: "suru", probabilities: { sorgusuz: 0.4, suru: 0.6 } },
    m_1: { type: "choice", value: "gundem", probabilities: { basin: 0.45, gundem: 0.55 } },
  });
  assert.equal(j.tur, "mesaj");
  assert.deepEqual(j.turlar, { gunluk: 0.35, mesaj: 0.65 });
  assert.equal(j.cumle, "Bir mesaj gibi okunuyor: sürü psikolojisi, gündem ve öfke.", "kahve teması yok, adıyla kalır, cümleye girmez");
  assert.deepEqual(j.secimler.map((s) => [s.metin, s.kaynak]), [["sürü psikolojisi", "jev"], ["gündem", "jev"], ["öfke", "tek"], ["kahve", "tek"]]);
  assert.equal(j.guven, 0.575);
  const g = yorumKur(["koyun", "gazete"], { tur: { type: "choice", value: "gunluk", probabilities: { gunluk: 0.7, mesaj: 0.3 } } });
  assert.equal(g.tur, "gunluk");
  assert.match(g.cumle, /^Uyuyamadım, koyun saydım/);
  assert.equal(yorumKur(["koyun", "gazete"], { tur: { type: "choice", value: "uydurma" } }).turKaynak, "kural", "seçenek dışı cevap kullanılmaz");
  assert.equal(mesajCumlesi([{ tema: true, metin: "adalet" }, { tema: true, metin: "adalet" }]), "Bir mesaj gibi okunuyor: adalet.");
  assert.ok(oneriAdaylari(["para"]).includes("terazi"), "sembolik resimden sonra başka semboller de önerilir");
  assert.ok(!oneriAdaylari(["mutlu"]).includes("terazi"));
});

t("cümle kuralları: önek, bağlaç, zıt duygu arasında ama, son parçadan önce ve", () => {
  assert.equal(cumleKur(sec(["yagmur", "ev", "film", "mutlu"])), "Yağmur yağdı, evdeydim, film izledim ve mutluyum.");
  assert.equal(cumleKur(sec(["sabah", "cok", "yorgun"], [null, null, "yoruldum"])), "Sabah çok yoruldum.", "önek tekrarlanmaz");
  assert.equal(cumleKur(sec(["cok", "yorgun"])), "Çok yorgunum.");
  assert.equal(cumleKur(sec(["yorgun", "kahve"], [null, "iyi"])), "Yorgunum ama kahve iyi geldi.", "zıt duygu: ama");
  assert.equal(cumleKur(sec(["is", "cunku", "yorgun"], ["uzun"])), "İş yerinde uzun bir gün geçirdim çünkü yorgunum.", "bağlaç ve Türkçe büyük İ");
  assert.equal(cumleKur(sec(["ama", "mutlu"])), "Mutluyum.", "baştaki bağlaç atlanır");
  assert.equal(cumleKur(sec(["mutlu", "ama"])), "Mutluyum.", "sondaki bağlaç atlanır");
  assert.equal(cumleKur(sec(["mutlu", "sonra", "ev"])), "Mutluyum, sonra evdeydim.");
  assert.equal(cumleKur(sec(["gece"])), "Gece uzun sürdü.", "sonda kalan önek tek hâliyle");
  assert.equal(cumleKur(sec(["ders", "gece"])), "Ders çalıştım ve gece uzun sürdü.");
  // aynı girdi, aynı cümle
  const s = sec(["ben", "yorgun", "is", "kahve", "mutlu"], ["vakit", "yoruldum", "iste", "iyi", "keyif"]);
  assert.equal(cumleKur(s), cumleKur(JSON.parse(JSON.stringify(s))));
});

t("Jev soruları: tek anlamlı kartlar sorulmaz; seçenekler kartın sabit anlamları", () => {
  const q = anlamSorulari(["sabah", "ama", "kahve"]);
  assert.deepEqual(Object.keys(q), ["a_0", "a_2"]);
  assert.deepEqual(Object.keys(q.a_2.criteria), KART.kahve.anlamlar.map((a) => a.id));
  assert.match(q.a_2.instructions, /sabah, ama, kahve/);
});

t("anlam okuma: Jev'in olasılığı; cevap yoksa duyguya uyan kural; ortalama güven", () => {
  const ids = ["yorgun", "kahve"];
  const j = anlamlariSec(ids, { a_0: { type: "choice", value: "uyku", probabilities: { yorgun: 0.2, yoruldum: 0.3, uyku: 0.5 } }, a_1: { type: "choice", value: "ihtiyac", probabilities: { ic: 0.1, iyi: 0.2, ihtiyac: 0.7 } } });
  assert.deepEqual(j.map((x) => [x.anlam, x.olasilik, x.kaynak]), [["uyku", 0.5, "jev"], ["ihtiyac", 0.7, "jev"]]);
  assert.equal(ortalamaGuven(j), 0.6);
  const k = anlamlariSec(ids, {});
  assert.equal(k[0].kaynak, "kural");
  assert.equal(k[1].anlam, "ihtiyac", "olumsuz duyguya uyan anlam");
  assert.equal(ortalamaGuven(k), null);
  const uydurma = anlamlariSec(["kahve"], { a_0: { type: "choice", value: "uydurma" } });
  assert.equal(uydurma[0].kaynak, "kural", "seçenek dışı cevap kullanılmaz");
});

t("öneri: kural adayları seçilenleri içermez, en fazla 12; Jev olasılık sırası; cevap yoksa kural", () => {
  const a = oneriAdaylari(["yorgun", "cok"]);
  assert.ok(a.length <= 12 && a.length > 4);
  assert.ok(!a.includes("yorgun") && !a.includes("cok"));
  const { adaylar, sorular } = oneriSorusu(["yorgun"]);
  assert.deepEqual(Object.keys(sorular.sonraki.criteria), adaylar);
  const p = Object.fromEntries(adaylar.map((id, i) => [id, i === 3 ? 0.5 : 0.05]));
  const r = onerileriOku(adaylar, { type: "choice", value: adaylar[3], probabilities: p });
  assert.equal(r.kaynak, "jev");
  assert.equal(r.oneriler[0].id, adaylar[3]);
  assert.equal(r.oneriler.length, 4);
  assert.equal(onerileriOku(adaylar, null).kaynak, "kural");
  assert.ok(!oneriAdaylari(["ama"]).some((id) => KART[id].tur === "bag"), "bağlaçtan sonra bağlaç önerilmez");
});

t("doğrulama ve kota: resim sınırı, bilinmeyen resim; bağışla genişleyen kota; ayar sınırları", () => {
  assert.match(kartlariDogrula([]).hata, /En az bir/);
  assert.match(kartlariDogrula(["uydurma"]).hata, /Tanınmayan/);
  assert.equal(kartlariDogrula(["mutlu", "ev", "kahve"], 2).kota, true);
  assert.deepEqual(kartlariDogrula(["mutlu", "ev"], 5).ids, ["mutlu", "ev"]);
  const a = VARSAYILAN_AYARLAR;
  assert.deepEqual(kotaHesapla(a, {}), { paylasimHakki: 3, kullanilan: 0, kalan: 3, resimSiniri: 5, bagisSayisi: 0 });
  assert.deepEqual(kotaHesapla(a, { paylasim: "3" }), { paylasimHakki: 3, kullanilan: 3, kalan: 0, resimSiniri: 5, bagisSayisi: 0 });
  assert.deepEqual(kotaHesapla(a, { paylasim: "3", bagis: "1" }), { paylasimHakki: 6, kullanilan: 3, kalan: 3, resimSiniri: 8, bagisSayisi: 1 });
  assert.equal(kotaHesapla(a, { bagis: "5" }).resimSiniri, 12, "resim sınırı 12'yi geçmez");
  assert.equal(ayarlariDogrula({ gunlukPaylasim: "5" }).gunlukPaylasim, 5);
  assert.throws(() => ayarlariDogrula({ resimSiniri: 40 }), /1 ile 12/);
  assert.throws(() => ayarlariDogrula({ gunlukPaylasim: 0 }));
  assert.equal(bugun(Date.UTC(2026, 11, 20, 22, 30)), "2026-12-21", "İstanbul saatiyle gün");
});

console.log(`birim: ${n} test geçti`);
