// Kelimesiz'in deterministik çekirdeği (tarayıcı ve sunucu aynı kodu kullanır):
//   - Jev'e gidecek sorular: her resmin anlamı ve sıradaki resim önerisi. Sorular hep SABİT seçeneklidir.
//   - Jev'in cevaplarını okuma; cevap yoksa kural.
//   - Seçilen anlamlardan cümleyi kuran kurallar. Cümleyi kod kurar, model yazmaz.
import { KART, KARTLAR, KATEGORILER } from "./kartlar.js";

const buyukHarf = (s) => (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : s);

/** Geçerli kart dizisi: bilinen kimlikler, en fazla `sinir` resim */
export function kartlariDogrula(liste, sinir = 12) {
  if (!Array.isArray(liste)) return { hata: "Resim listesi geçersiz." };
  const ids = liste.filter((id) => typeof id === "string" && KART[id]);
  if (ids.length !== liste.length) return { hata: "Tanınmayan bir resim var." };
  if (!ids.length) return { hata: "En az bir resim seç." };
  if (ids.length > sinir) return { hata: `Bu paylaşımda en fazla ${sinir} resim kullanabilirsin.`, kota: true };
  return { ids };
}

// ---------------------------------------------------------------- anlam
/** Jev'e her resim için bir soru: "bu paylaşımda bu resim hangi anlamda?" (tek anlamlı kartlar sorulmaz) */
export function anlamSorulari(ids) {
  const adlar = ids.map((id) => KART[id].ad).join(", ");
  const q = {};
  ids.forEach((id, i) => {
    const kart = KART[id];
    if (kart.anlamlar.length < 2) return;
    q[`a_${i}`] = {
      type: "choice",
      instructions: `Biri bugününü kelime kullanmadan, yalnızca resimlerle anlattı. Resimler sırasıyla: ${adlar}. ${i + 1}. resim ("${kart.ad}") bu paylaşımda büyük olasılıkla ne anlatıyor? Diğer resimlerle birlikte en tutarlı anlamı seç.`,
      criteria: Object.fromEntries(kart.anlamlar.map((x) => [x.id, x.metin])),
    };
  });
  return q;
}

/** Kural: paylaşımdaki duyguların yönüne uyan ilk anlam; duygu yoksa kartın ilk anlamı */
function kuralAnlam(kart, ids) {
  const yon = ids.map((id) => KART[id]).filter((x) => x.kat === "duygu").reduce((t, x) => t + x.anlamlar[0].deger, 0);
  if (yon !== 0) {
    const uyan = kart.anlamlar.find((x) => Math.sign(x.deger) === Math.sign(yon));
    if (uyan) return uyan;
  }
  return kart.anlamlar[0];
}

/**
 * Jev'in cevaplarıyla her resmin anlamı. Cevap yoksa (Jev'e ulaşılamadı) kural seçer.
 * @returns {{ kart: string, anlam: string, metin: string, olasilik: number|null, kaynak: "jev"|"kural"|"tek" }[]}
 */
export function anlamlariSec(ids, cevaplar = {}) {
  return ids.map((id, i) => {
    const kart = KART[id];
    if (kart.anlamlar.length < 2) return { kart: id, anlam: kart.anlamlar[0].id, metin: kart.anlamlar[0].metin, olasilik: null, kaynak: "tek" };
    const c = cevaplar[`a_${i}`];
    const x = c && c.type === "choice" ? kart.anlamlar.find((y) => y.id === c.value) : null;
    if (x) {
      const p = c.probabilities ? Number(c.probabilities[x.id]) : typeof c.confidence === "number" ? c.confidence : null;
      return { kart: id, anlam: x.id, metin: x.metin, olasilik: Number.isFinite(p) ? p : null, kaynak: "jev" };
    }
    const r = kuralAnlam(kart, ids);
    return { kart: id, anlam: r.id, metin: r.metin, olasilik: null, kaynak: "kural" };
  });
}

/**
 * Seçilen anlamlardan cümle. Kurallar sabittir:
 *   - önek ("sabah", "çok") sonraki parçanın önüne gelir; sonda kalırsa kartın tek başına hâli kullanılır
 *   - bağlaç ("ama", "çünkü", "sonra") iki parçanın arasına girer; başta ya da sonda kalırsa atlanır
 *   - bağlaç yoksa: duygu yönü değişen iki parça arasına "ama", son parçanın önüne "ve", diğerlerine virgül
 */
export function cumleKur(secimler) {
  const parcalar = [];
  let onekler = [];
  let sonOnekKart = null;
  let bag = null;
  for (const s of secimler) {
    const kart = KART[s.kart];
    const anlam = kart.anlamlar.find((x) => x.id === s.anlam) || kart.anlamlar[0];
    if (kart.tur === "bag") { if (parcalar.length) bag = anlam.metin; continue; }
    if (kart.tur === "onek") { onekler.push(anlam.metin); sonOnekKart = kart; continue; }
    // "çok" + "çok yoruldum" → "çok yoruldum": parça zaten aynı sözle başlıyorsa önek tekrarlanmaz
    const onekSiz = onekler.filter((o) => !anlam.metin.startsWith(`${o} `));
    parcalar.push({ metin: [...onekSiz, anlam.metin].join(" "), deger: anlam.deger, bag });
    onekler = [];
    sonOnekKart = null;
    bag = null;
  }
  if (onekler.length) {
    const onceki = onekler.slice(0, -1);
    parcalar.push({ metin: [...onceki, sonOnekKart.tek].join(" "), deger: 0, bag });
  }
  if (!parcalar.length) return "";
  let cumle = parcalar[0].metin;
  let yon = parcalar[0].deger;
  for (let i = 1; i < parcalar.length; i++) {
    const p = parcalar[i];
    let ayrac;
    if (p.bag === "sonra") ayrac = ", sonra ";
    else if (p.bag) ayrac = ` ${p.bag} `;
    else if (yon && p.deger && Math.sign(yon) !== Math.sign(p.deger)) ayrac = " ama ";
    else if (i === parcalar.length - 1) ayrac = " ve ";
    else ayrac = ", ";
    cumle += ayrac + p.metin;
    if (p.deger) yon = p.deger;
  }
  return `${buyukHarf(cumle)}.`;
}

/** Ortalama güven (yalnızca Jev'in seçtiği anlamlar) */
export function ortalamaGuven(secimler) {
  const p = secimler.filter((s) => s.kaynak === "jev" && s.olasilik != null).map((s) => s.olasilik);
  return p.length ? p.reduce((a, b) => a + b, 0) / p.length : null;
}

// ---------------------------------------------------------------- sıradaki resim
// Bir resimden sonra hangi türden resim gelmesi doğaldır (kural sırası). Jev bu adaylar arasından seçer.
const SONRAKI = {
  bos: ["duygu", "zaman", "kisi", "yer"],
  kisi: ["duygu", "eylem", "yer"],
  duygu: ["soz", "eylem", "yer", "sey"],
  eylem: ["duygu", "yer", "sey"],
  yer: ["eylem", "duygu", "sey"],
  sey: ["duygu", "eylem", "soz"],
  zaman: ["eylem", "duygu", "yer"],
  soz: ["duygu", "eylem", "sey"],
};
/** Kural sırasıyla en fazla 12 aday: tercih edilen kategorilerden sırayla, seçilmiş olanlar hariç */
export function oneriAdaylari(ids, enFazla = 12) {
  const son = ids.length ? KART[ids.at(-1)] : null;
  const kats = son ? (son.tur === "onek" ? ["duygu", "eylem", "yer"] : SONRAKI[son.kat]) : SONRAKI.bos;
  const secili = new Set(ids);
  const sira = [];
  // her kategoriden sırayla birer kart alarak çeşitlilik sağla
  const havuz = kats.map((kat) => KARTLAR.filter((x) => x.kat === kat && !secili.has(x.id) && !(son?.tur === "bag" && x.tur === "bag")));
  for (let tur = 0; sira.length < enFazla && havuz.some((h) => h.length > tur); tur++) {
    for (const h of havuz) if (h[tur] && sira.length < enFazla) sira.push(h[tur].id);
  }
  return sira;
}
export function oneriSorusu(ids) {
  const adaylar = oneriAdaylari(ids);
  const once = ids.length ? ids.map((id) => KART[id].ad).join(", ") : "henüz resim seçmedi";
  return {
    adaylar,
    sorular: adaylar.length < 2 ? {} : {
      sonraki: {
        type: "choice",
        instructions: `Biri bugününü kelime kullanmadan, yalnızca resimlerle anlatıyor. Şimdiye kadar seçtikleri: ${once}. Anlattığı günü en anlaşılır biçimde sürdürecek sıradaki resim hangisi?`,
        criteria: Object.fromEntries(adaylar.map((id) => [id, `${KART[id].ad} (${KART[id].anlamlar.map((x) => x.metin).join(" / ")})`])),
      },
    },
  };
}
/** Öneriler: Jev'in olasılık sırası; cevap yoksa kural sırası */
export function onerileriOku(adaylar, cevap, kac = 4) {
  if (cevap && cevap.type === "choice" && cevap.probabilities) {
    const p = cevap.probabilities;
    return { kaynak: "jev", oneriler: [...adaylar].sort((a, b) => (Number(p[b]) || 0) - (Number(p[a]) || 0)).slice(0, kac).map((id) => ({ id, olasilik: Number(p[id]) || 0 })) };
  }
  if (cevap && cevap.type === "choice" && adaylar.includes(cevap.value)) {
    return { kaynak: "jev", oneriler: [cevap.value, ...adaylar.filter((x) => x !== cevap.value)].slice(0, kac).map((id, i) => ({ id, olasilik: i === 0 ? cevap.confidence ?? null : null })) };
  }
  return { kaynak: "kural", oneriler: adaylar.slice(0, kac).map((id) => ({ id, olasilik: null })) };
}

export { KATEGORILER };
