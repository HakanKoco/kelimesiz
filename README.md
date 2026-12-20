# Kelimesiz

**Bugün nasılsın? Kelimesiz anlat.**

Kelimesiz, gününü yazı yazmadan, yalnızca resimli kartlarla paylaştığın küçük bir sosyal akıştır. Kartları seçersin, Jev her resmin o paylaşımda ne anlama geldiğini seçer, sabit kurallar bunu tek cümleye bağlar ve paylaşım herkesin gördüğü akışa düşer.

![Kart seçimi ve akış](docs/ekran/2-paylasim.png)

## Motivasyon

Konuşamayan ya da konuşmakta zorlanan pek çok insan her gün resimli kartlarla iletişim kurar (alternatif ve destekleyici iletişim, AAC). Kelimeleri, birinin onlara kart eklemesiyle sınırlıdır; anlaşılmak da çoğu zaman karşısındakinin tahminine kalır.

Kelimesiz bu deneyimi, konuşabilen insanlara bir paylaşımlığına yaşatır:

- Kartlar sınırlıdır; günlük paylaşım hakkı ve paylaşım başına resim sayısı kotalıdır.
- Kotayı aşmak için bağış yapılır. Bağışlar **göstermeliktir**: bu bir ders projesidir, gerçek ödeme alınmaz, kart bilgisi istenmez. Toplanan tutar yalnızca yönetici panelinde, bir sayaç olarak görünür.

## Jev nasıl kullanılıyor (deterministik, üretken model yok)

Sitede üretken yapay zekâ **yoktur**. Jev (TypeSafe System One) yalnızca önceden yazılmış seçenekler arasından seçim yapar ve her seçeneğin olasılığını döner. Jev'in iki görevi var:

1. **Sıradaki resmi önermek.** Seçilen kartlara göre kurallar 12 aday kart çıkarır; Jev bunları olasılığa göre sıralar, ilk 4'ü yüzdesiyle gösterilir.
2. **Her resmin anlamını seçmek.** Her kartın 2–4 sabit anlamı vardır (ör. kahve: "kahve içtim" / "kahve iyi geldi" / "kahveye ihtiyacım var"). Jev, diğer resimlere bakarak her kart için en olası anlamı seçer.

Cümleyi Jev değil kod kurar (`public/shared/cumle.js`): önek kartlar ("sabah", "çok") sonraki parçaya eklenir, bağlaç kartlar ("ama", "çünkü", "sonra") parçaları bağlar, olumlu–olumsuz duygu arasına "ama", son parçanın önüne "ve" gelir.

Aynı resim dizisi her zaman aynı sonucu verir: Jev'in cevabı dizinin özetiyle 30 gün önbelleğe alınır. Jev'e ulaşılamazsa başka bir model denenmez; anlamları ve önerileri sabit kurallar seçer ve paylaşımda bu belirtilir.

## Özellikler

- 7 kategori, 72 kart (renkler AAC'deki Fitzgerald anahtarına göre: kişi sarı, duygu mavi, eylem yeşil, yer mor, şey turuncu…)
- Paylaşımda her kartın altında Jev'in seçtiği anlam ve yüzdesi, altında "Jev'in yorumu"
- Varsayılan kota: günde 3 paylaşım, paylaşım başına 5 resim; bağış başına +3 paylaşım, +3 resim (yönetici panelinden değişir)
- Hesap yok: kota cihaz başına; sunucuda yalnızca cihaz kimliğinin özeti tutulur
- Yönetici paneli (sağda, yalnızca yöneticiye görünür): göstermelik bakiye, bağış/paylaşım sayıları, son bağışlar, kota ayarları, paylaşım silme

![Yönetici paneli](docs/ekran/4-yonetici.png)

## Yayına alma (Vercel)

1. Depoyu Vercel'e içe aktar (Framework: Other; derleme komutu gerekmez).
2. **Storage → Upstash Redis** ekleyip projeye bağla. Bağlanınca `KV_REST_API_URL` ve `KV_REST_API_TOKEN` kendiliğinden eklenir. Bağlanmazsa veriler bellekte kalır ve sunucu yeniden başlayınca silinir.
3. **Settings → Environment Variables**:
   - `JEV_API_KEY`: Jev API anahtarı
   - `ADMIN_SIFRE`: yönetici şifresi (en az 8 karakter)
   - İsteğe bağlı: `JEV_MODEL` (varsayılan `jev-latest`), `JEV_URL`, `JEV_TIMEOUT_MS`
4. Yeniden dağıt (Redeploy).

## Geliştirme

```bash
npm run dev        # http://localhost:3000 (Upstash yoksa bellek deposu)
npm test           # birim + API testleri (sahte Jev ile)
npm run test:e2e   # tarayıcıda uçtan uca (Playwright gerekir)
```

## Lisanslar

- Resimler: [OpenMoji](https://openmoji.org), CC BY-SA 4.0 (`public/semboller/LICENSE-OpenMoji.txt`)
- Yazı tipi: Atkinson Hyperlegible Next, Braille Institute, SIL Open Font License 1.1 (`public/yazi/LICENSE-OFL.txt`)
