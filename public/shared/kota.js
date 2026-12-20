// Kota kuralları (göstermelik bağışla genişler). Sunucu uygular, arayüz aynı hesabı gösterir.
export const VARSAYILAN_AYARLAR = Object.freeze({
  gunlukPaylasim: 3, // bir cihazın günde paylaşabileceği gönderi
  resimSiniri: 5, // bir paylaşımdaki en fazla resim
  bagisEkPaylasim: 3, // her bağışın o gün için eklediği paylaşım
  bagisEkResim: 3, // her bağışın o gün için eklediği resim hakkı
});
export const BAGIS_TUTARLARI = [20, 50, 100]; // göstermelik, TL
export const UST_SINIR = { gunlukPaylasim: 50, resimSiniri: 12, bagisEkPaylasim: 20, bagisEkResim: 7 };

/** Admin'in gönderdiği ayarları sınırlar içinde tam sayıya çevirir */
export function ayarlariDogrula(girdi = {}, mevcut = VARSAYILAN_AYARLAR) {
  const out = { ...mevcut };
  for (const [k, ust] of Object.entries(UST_SINIR)) {
    if (girdi[k] === undefined) continue;
    const n = Math.round(Number(girdi[k]));
    if (!Number.isFinite(n) || n < 1 || n > ust) throw Object.assign(new Error(`${k} 1 ile ${ust} arasında olmalı.`), { status: 400 });
    out[k] = n;
  }
  return out;
}

/** gunluk: { paylasim, bagis } (o gün için sayaçlar) */
export function kotaHesapla(ayarlar, gunluk = {}) {
  const bagis = Number(gunluk.bagis || 0);
  const hak = ayarlar.gunlukPaylasim + bagis * ayarlar.bagisEkPaylasim;
  const kullanilan = Number(gunluk.paylasim || 0);
  return {
    paylasimHakki: hak,
    kullanilan,
    kalan: Math.max(0, hak - kullanilan),
    resimSiniri: Math.min(UST_SINIR.resimSiniri, ayarlar.resimSiniri + bagis * ayarlar.bagisEkResim),
    bagisSayisi: bagis,
  };
}

/** İstanbul saatine göre bugünün tarihi (kota günü) */
export function bugun(t = Date.now()) {
  return new Date(t + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
