// Kelimesiz istemcisi. Kartlar ve kurallar public/shared'dan gelir; anlam ve öneri sunucuda Jev'e sorulur.
import { KARTLAR, KART, KATEGORILER, sembolYolu } from "/shared/kartlar.js";

const $ = (id) => document.getElementById(id);
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const yuzde = (p) => `%${Math.round(p * 100)}`;

// Cihaz kimliği: tarayıcıda rastgele üretilir, sunucuda yalnızca özeti tutulur (kota için)
function cihaz() {
  try {
    let c = localStorage.getItem("kelimesiz-cihaz");
    if (!c) { c = crypto.randomUUID(); localStorage.setItem("kelimesiz-cihaz", c); }
    return c;
  } catch { return (window.__cihaz ||= crypto.randomUUID()); }
}
async function api(yol, govde) {
  const res = await fetch(yol, govde === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error || `Sunucu hatası (HTTP ${res.status}).`), { status: res.status, kota: j.kota });
  return j;
}

const S = { secili: [], kategori: "duygu", kota: null, tutarlar: [20, 50, 100], tutar: null, oneriSayac: 0, yonetici: false, sira: "one" };

// ---------------------------------------------------------------- kart
function kartDugme(kart, { onclick, etiket, devreDisi } = {}) {
  return h("button", { type: "button", class: `kart k-${kart.kat}`, onclick, "aria-label": etiket || kart.ad, "aria-disabled": devreDisi ? "true" : null },
    h("img", { src: sembolYolu(kart), alt: "", width: "56", height: "56", loading: "lazy" }),
    h("span", {}, kart.ad));
}
function kartGoruntu(kart) {
  return h("div", { class: `kart k-${kart.kat}`, role: "img", "aria-label": kart.ad },
    h("img", { src: sembolYolu(kart), alt: "", width: "56", height: "56", loading: "lazy" }),
    h("span", { "aria-hidden": "true" }, kart.ad));
}

// ---------------------------------------------------------------- şerit ve ızgara
const sinir = () => S.kota?.resimSiniri ?? 5;
function ekle(id) {
  if (S.kota && S.kota.kalan <= 0) return bagisAc(`Bugünkü ${S.kota.paylasimHakki} paylaşım hakkını kullandın.`);
  if (S.secili.length >= sinir()) return bagisAc(`Bu paylaşımda en fazla ${sinir()} resim kullanabilirsin.`);
  S.secili.push(id);
  seritCiz();
  oneriGetir();
}
function cikar(i) {
  S.secili.splice(i, 1);
  seritCiz();
  oneriGetir();
}
function seritCiz() {
  $("seritKartlar").replaceChildren(...S.secili.map((id, i) => h("li", {}, kartDugme(KART[id], { onclick: () => cikar(i), etiket: `${KART[id].ad}, şeritten çıkar` }))));
  $("resimSayac").textContent = `${S.secili.length} / ${sinir()} resim`;
  $("paylas").disabled = !S.secili.length;
  $("temizle").disabled = !S.secili.length;
}
function sekmeleriCiz() {
  $("sekmeler").replaceChildren(...KATEGORILER.map((k) => h("button", {
    type: "button", role: "tab", class: `sekme k-${k.id}`, "aria-selected": String(S.kategori === k.id), id: `sekme-${k.id}`,
    onclick: () => { S.kategori = k.id; sekmeleriCiz(); izgaraCiz(); },
  }, k.ad)));
  $("izgara").setAttribute("aria-labelledby", `sekme-${S.kategori}`);
}
function izgaraCiz() {
  $("izgara").replaceChildren(...KARTLAR.filter((k) => k.kat === S.kategori).map((k) => kartDugme(k, { onclick: () => ekle(k.id) })));
}

// ---------------------------------------------------------------- Jev'in önerisi
let oneriZaman = 0;
function oneriGetir() {
  clearTimeout(oneriZaman);
  const sayac = ++S.oneriSayac;
  // Önceki öneriler, yenisi gelene kadar soluk kalır (sayfa zıplamasın)
  if ($("oneriListe").querySelector(".kart")) $("oneriListe").classList.add("yukleniyor");
  else $("oneriListe").replaceChildren(h("li", { class: "bekliyor" }, "Jev düşünüyor…"));
  $("oneriListe").setAttribute("aria-busy", "true");
  oneriZaman = setTimeout(async () => {
    try {
      const j = await api("/api/oneri", { kartlar: S.secili });
      if (sayac !== S.oneriSayac) return;
      $("oneriKaynak").textContent = j.kaynak === "jev" ? "· olasılığa göre" : "· Jev'e ulaşılamadı, kural sırası";
      $("oneriListe").replaceChildren(...j.oneriler.map((o) => h("li", {},
        kartDugme(KART[o.id], { onclick: () => ekle(o.id), etiket: `${KART[o.id].ad}${o.olasilik != null ? `, Jev ${yuzde(o.olasilik)}` : ""}` }),
        o.olasilik != null ? h("span", { class: "yuzde" }, yuzde(o.olasilik)) : null)));
    } catch (e) {
      if (sayac === S.oneriSayac) $("oneriListe").replaceChildren(h("li", { class: "bekliyor" }, e.message));
    }
    if (sayac === S.oneriSayac) { $("oneriListe").classList.remove("yukleniyor"); $("oneriListe").removeAttribute("aria-busy"); }
    document.body.dataset.oneri = String(Number(document.body.dataset.oneri || 0) + 1);
  }, 200);
}

// ---------------------------------------------------------------- kota ve bağış
function kotaCiz() {
  const k = S.kota;
  if (!k) return;
  $("kota").replaceChildren("Bugün ", h("b", {}, `${k.kalan} / ${k.paylasimHakki}`), " paylaşım hakkın kaldı · paylaşım başına en fazla ", h("b", {}, `${k.resimSiniri}`), " resim.",
    k.bagisSayisi ? ` Bugün ${k.bagisSayisi} bağışınla kotan genişledi.` : "");
  seritCiz();
}
async function kotaGetir() {
  try {
    const j = await api("/api/kota", { cihaz: cihaz() });
    S.kota = j.kota;
    S.tutarlar = j.bagisTutarlari || S.tutarlar;
    kotaCiz();
  } catch (e) { $("kota").textContent = e.message; }
}
function bagisAc(neden) {
  $("bagisNeden").textContent = neden;
  $("bagisDurum").textContent = "";
  $("bagisDurum").className = "durum";
  S.tutar = null;
  $("bagisYap").disabled = true;
  $("tutarlar").replaceChildren(...S.tutarlar.map((t) => h("button", { type: "button", class: "tutar", "aria-pressed": "false", onclick: (e) => {
    S.tutar = t;
    for (const b of $("tutarlar").children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
    $("bagisYap").disabled = false;
  } }, `${t} TL`)));
  $("bagisPenceresi").showModal();
}
$("bagisYap").addEventListener("click", async () => {
  if (!S.tutar) return;
  $("bagisYap").disabled = true;
  try {
    const j = await api("/api/bagis", { cihaz: cihaz(), tutar: S.tutar });
    S.kota = j.kota;
    kotaCiz();
    $("bagisDurum").textContent = j.mesaj;
    setTimeout(() => $("bagisPenceresi").close(), 1600);
    if (S.yonetici) yoneticiCiz();
  } catch (e) {
    $("bagisDurum").textContent = e.message;
    $("bagisDurum").className = "durum hata";
    $("bagisYap").disabled = false;
  }
});

// ---------------------------------------------------------------- paylaş ve akış
$("temizle").addEventListener("click", () => { S.secili = []; seritCiz(); oneriGetir(); });
$("paylas").addEventListener("click", async () => {
  if (!S.secili.length) return;
  $("paylas").disabled = true;
  $("paylas").textContent = "Jev okuyor…";
  try {
    const j = await api("/api/paylas", { cihaz: cihaz(), kartlar: S.secili });
    S.kota = j.kota;
    S.secili = [];
    kotaCiz();
    oneriGetir();
    $("akisListe").querySelector(".bos")?.remove();
    $("akisListe").prepend(gonderiCiz(j.paylasim, true));
    if (j.uyari) $("akisListe").firstChild.append(h("p", { class: "gonderi-alt" }, j.uyari));
    if (S.yonetici) yoneticiCiz();
  } catch (e) {
    if (e.kota) { S.kota = e.kota; kotaCiz(); }
    if (e.status === 429) bagisAc(e.message);
    else alertSatir(e.message);
  } finally {
    $("paylas").textContent = "Paylaş";
    $("paylas").disabled = !S.secili.length;
  }
});
function alertSatir(m) {
  $("kota").textContent = m;
}
function zamanOnce(t) {
  const sn = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (sn < 60) return "az önce";
  if (sn < 3600) return `${Math.round(sn / 60)} dk önce`;
  if (sn < 86400) return `${Math.round(sn / 3600)} sa önce`;
  return new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}
// Diğer okumanın olasılığı yeterince yüksekse küçük bir not: "%38 gündelik okuma da olabilir"
function ikinciOkuma(p) {
  if (!p.turlar) return null;
  const diger = p.tur === "mesaj" ? p.turlar.gunluk : p.turlar.mesaj;
  if (!(diger >= 0.2)) return null;
  return p.tur === "mesaj" ? `${yuzde(diger)} gündelik okuma da olabilir` : `${yuzde(diger)} bir mesaj olarak da okunabilir`;
}
function fircaDugme(p) {
  const etiket = (x) => `Fırça ver (beğen), ${x.firca} fırça`;
  const b = h("button", { type: "button", class: "firca", "aria-pressed": String(Boolean(p.verdim)), "aria-label": etiket(p), title: "Fırça ver (beğen)" },
    h("img", { src: "/semboller/1F58C.svg", alt: "" }), h("span", {}, String(p.firca || 0)));
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      const j = await api("/api/firca", { cihaz: cihaz(), id: p.id });
      Object.assign(p, j);
      b.setAttribute("aria-pressed", String(j.verdim));
      b.setAttribute("aria-label", etiket(j));
      b.querySelector("span").textContent = String(j.firca);
    } catch (e) { alertSatir(e.message); }
    b.disabled = false;
  });
  return b;
}
function gonderiCiz(p, yeni = false) {
  const kaynak = p.kaynak === "jev" ? `Jev ${p.guven != null ? `ortalama ${yuzde(p.guven)} emin` : ""}` : "Jev'e ulaşılamadı; anlamları kurallar seçti";
  const ikinci = ikinciOkuma(p);
  return h("li", { class: `gonderi ${yeni ? "yeni" : ""} ${p.tur === "mesaj" ? "mesaj" : ""}`, "data-id": p.id, "data-tur": p.tur || "gunluk" },
    h("ol", { class: "gonderi-kartlar", "aria-label": "Resimler ve anlamları" }, p.kartlar.map((id, i) => {
      const s = p.secimler[i];
      return h("li", {}, kartGoruntu(KART[id]),
        h("span", { class: "anlam" }, h("b", {}, s.metin), s.olasilik != null ? ` ${yuzde(s.olasilik)}` : ""));
    })),
    h("p", { class: "yorum" }, p.cumle),
    h("div", { class: "gonderi-alt" }, fircaDugme(p), h("span", {}, zamanOnce(p.zaman)), h("span", {}, kaynak),
      ikinci ? h("span", { class: "ikinci" }, ikinci) : null,
      S.yonetici ? h("button", { type: "button", class: "baglanti sil", onclick: () => sil(p.id) }, "Sil") : null));
}
const SIRA_NOT = { one: "son 24 saatte en çok fırça alanlar", yeni: "en son paylaşılanlar" };
async function akisGetir() {
  try {
    const j = await api("/api/akis", { cihaz: cihaz(), sira: S.sira });
    if (j.sira !== S.sira) return;
    const bos = S.sira === "one" ? "Son 24 saatte paylaşım yok. İlk sen anlat." : "Henüz kimse paylaşmadı. İlk sen anlat.";
    $("akisListe").replaceChildren(...(j.paylasimlar.length ? j.paylasimlar.map((p) => gonderiCiz(p)) : [h("li", { class: "bos" }, bos)]));
  } catch (e) {
    $("akisListe").replaceChildren(h("li", { class: "bos" }, e.message));
  }
}
function siraSec(sira) {
  S.sira = sira;
  $("siraOne").setAttribute("aria-selected", String(sira === "one"));
  $("siraYeni").setAttribute("aria-selected", String(sira === "yeni"));
  $("siraNot").textContent = SIRA_NOT[sira];
  akisGetir();
}
$("siraOne").addEventListener("click", () => siraSec("one"));
$("siraYeni").addEventListener("click", () => siraSec("yeni"));
$("yenile").addEventListener("click", akisGetir);

// ---------------------------------------------------------------- yönetici
$("yoneticiGiris").addEventListener("click", () => { $("girisDurum").textContent = ""; $("girisPenceresi").showModal(); $("sifre").focus(); });
$("girisVazgec").addEventListener("click", () => $("girisPenceresi").close());
$("girisFormu").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/yonetici", { islem: "giris", sifre: $("sifre").value });
    $("sifre").value = "";
    $("girisPenceresi").close();
    await yoneticiCiz();
    akisGetir();
  } catch (err) {
    $("girisDurum").textContent = err.message;
    $("girisDurum").className = "durum hata";
  }
});
$("cikis").addEventListener("click", async () => {
  await api("/api/yonetici", { islem: "cikis" }).catch(() => {});
  S.yonetici = false;
  $("yonetici").hidden = true;
  $("duzen").classList.remove("yonetici-acik");
  akisGetir();
});
async function sil(id) {
  await api("/api/yonetici", { islem: "sil", id }).catch((e) => alertSatir(e.message));
  akisGetir();
  yoneticiCiz();
}
const AYAR_AD = { gunlukPaylasim: "Günlük paylaşım", resimSiniri: "Paylaşım başına resim", bagisEkPaylasim: "Bağış başına ek paylaşım", bagisEkResim: "Bağış başına ek resim" };
async function yoneticiCiz() {
  let d;
  try { d = await api("/api/yonetici", { islem: "durum" }); } catch { S.yonetici = false; $("yonetici").hidden = true; $("duzen").classList.remove("yonetici-acik"); return; }
  S.yonetici = true;
  $("yonetici").hidden = false;
  $("duzen").classList.add("yonetici-acik");
  const tl = new Intl.NumberFormat("tr-TR");
  const form = h("form", { "aria-label": "Kota ayarları" },
    Object.entries(AYAR_AD).flatMap(([k, ad]) => [h("label", { for: `ayar-${k}` }, ad), h("input", { id: `ayar-${k}`, type: "number", min: "1", max: "50", value: String(d.ayarlar[k]), name: k })]),
    h("button", { type: "submit", class: "dugme kucuk ayar-kaydet" }, "Kaydet"),
    h("p", { class: "durum", id: "ayarDurum", role: "status" }));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ayarlar = Object.fromEntries(Object.keys(AYAR_AD).map((k) => [k, Number(form.elements[k].value)]));
    try { await api("/api/yonetici", { islem: "ayar", ayarlar }); form.querySelector("#ayarDurum").textContent = "Kaydedildi."; kotaGetir(); }
    catch (err) { form.querySelector("#ayarDurum").textContent = err.message; }
  });
  $("yoneticiIcerik").replaceChildren(
    !d.kaliciDepo ? h("p", { class: "uyari-kutu" }, "Kalıcı depo bağlı değil: veriler sunucu yeniden başlayınca silinir. Vercel'de Storage → Upstash Redis bağla.") : null,
    !d.jevAyarli ? h("p", { class: "uyari-kutu" }, "JEV_API_KEY ayarlı değil: anlamları kurallar seçiyor.") : null,
    h("p", { class: "bakiye-not" }, "Göstermelik bakiye"),
    h("p", { class: "bakiye", id: "bakiye" }, `${tl.format(d.bakiye)} TL`),
    h("p", { class: "bakiye-not" }, "Gerçek para akışı yok; yalnızca yöneticiye görünür."),
    h("dl", {},
      h("dt", {}, "Bağış"), h("dd", {}, String(d.bagisSayisi)),
      h("dt", {}, "Paylaşım (toplam)"), h("dd", {}, String(d.paylasimSayisi)),
      h("dt", {}, "Anlamı Jev seçti"), h("dd", {}, String(d.jev)),
      h("dt", {}, "Anlamı kurallar seçti"), h("dd", {}, String(d.kural)),
      h("dt", {}, "Gündelik okunan"), h("dd", {}, String(d.gunluk)),
      h("dt", {}, "Mesaj okunan"), h("dd", {}, String(d.mesaj)),
      h("dt", {}, "Verilen fırça"), h("dd", {}, String(d.firca))),
    h("h3", {}, "Kota ayarları"), form,
    h("h3", {}, "Son bağışlar"),
    h("ul", {}, d.sonBagislar.length ? d.sonBagislar.map((b) => h("li", {}, `${tl.format(b.tutar)} TL · cihaz ${b.cihaz} · ${zamanOnce(b.zaman)}`)) : h("li", {}, "Henüz bağış yok.")));
}

// ---------------------------------------------------------------- başlangıç
sekmeleriCiz();
izgaraCiz();
seritCiz();
oneriGetir();
kotaGetir();
akisGetir();
api("/api/yonetici", { islem: "oturum" }).then((j) => { if (j.yonetici) yoneticiCiz().then(akisGetir); }).catch(() => {});
setInterval(() => { if (!document.hidden) akisGetir(); }, 45000);
