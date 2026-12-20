// Kelimesiz kart seti. Her kart bir resim (OpenMoji, CC BY-SA 4.0) ve o resmin bir paylaşımda gelebileceği
// SABİT anlamlardır. Jev bir paylaşımdaki her resim için bu anlamlardan birini seçer; cümleyi kod kurar.
// Model hiçbir zaman metin yazmaz.
//
// tur:  "cumle" → anlam tek başına bir cümle parçasıdır ("kahve iyi geldi")
//       "onek"  → sonraki parçanın önüne gelir ("sabah" + "çok yoruldum"); sonda kalırsa "tek" kullanılır
//       "bag"   → iki parça arasına bağlaç olarak girer ("ama", "çünkü")
// deger: anlamın duygu yönü (+1 iyi, 0 nötr, -1 kötü); bağlaçsız iki zıt parça arasına kod "ama" koyar.
//
// mesajlar: bazı resimler gündelik anlamlarının yanında bir göndermeyi de taşıyabilir (koyun: "koyun saydım" ya da
// "sorgusuz takip"). Bir paylaşımın gündelik mi yoksa doğrudan söylenemeyen bir şeye gönderme mi olduğunu Jev
// olasılıkla seçer (cumle.js). Mesaj anlamları HER ZAMAN genel temalardır ("haksız kazanç", "adalet"); kart setinde
// gerçek kişi adı ya da fotoğrafı yoktur ve site hiçbir kişi hakkında cümle kurmaz. Bağlantıyı okuyan kurar.
//
// Kategori renkleri, resimli iletişim panolarında yaygın kullanılan Fitzgerald anahtarından uyarlandı:
// kişiler sarı, yapılanlar yeşil, duygular mavi, şeyler turuncu, yerler mor, küçük sözler pembe.

export const KATEGORILER = [
  { id: "kisi", ad: "Kişiler" },
  { id: "duygu", ad: "Duygular" },
  { id: "eylem", ad: "Yaptıklarım" },
  { id: "yer", ad: "Yerler" },
  { id: "sey", ad: "Şeyler" },
  { id: "zaman", ad: "Zaman ve hava" },
  { id: "soz", ad: "Küçük sözler" },
];

const a = (id, metin, deger = 0) => ({ id, metin, deger });
const k = (id, ad, kat, sembol, anlamlar, ek = {}) => ({ id, ad, kat, sembol, tur: "cumle", anlamlar, ...ek });

export const KARTLAR = [
  // ---------------- kişiler
  k("ben", "ben", "kisi", "1F64B", [a("vakit", "kendime vakit ayırdım", 1), a("bas", "kendimle baş başaydım"), a("dinle", "kendimi dinledim")]),
  k("aile", "ailem", "kisi", "1F46A", [a("vakit", "ailemle vakit geçirdim", 1), a("ozle", "ailemi özledim", -1), a("konus", "ailemle konuştum")]),
  k("arkadas", "arkadaşlarım", "kisi", "1F9D1-200D-1F91D-200D-1F9D1", [a("bulus", "arkadaşlarımla buluştum", 1), a("ozle", "arkadaşlarımı özledim", -1), a("konus", "bir arkadaşımla konuştum")]),
  k("sevgili", "sevgilim", "kisi", "1F491", [a("vakit", "sevgilimle vakit geçirdim", 1), a("ozle", "sevgilimi özledim", -1), a("tartis", "sevgilimle tartıştım", -1)]),
  k("cocuk", "çocuklar", "kisi", "1F9D2", [a("vakit", "çocuklarla vakit geçirdim", 1), a("ugras", "çocuklarla uğraştım")]),
  k("hayvan", "kedim", "kisi", "1F408", [a("oyna", "kedimle oynadım", 1), a("besle", "sokak hayvanlarını besledim", 1), a("vakit", "evcil hayvanımla vakit geçirdim", 1)]),
  k("kadin", "kadın", "kisi", "1F469", [a("konus", "bir kadınla konuştum"), a("tanis", "bir kadınla tanıştım", 1)]),
  k("erkek", "adam", "kisi", "1F468", [a("konus", "bir adamla konuştum"), a("tanis", "bir adamla tanıştım", 1)]),
  k("koyun", "koyun", "kisi", "1F411", [a("say", "uyuyamadım, koyun saydım", -1), a("uy", "kalabalığa uydum")]),
  k("isaret", "işaret dili", "kisi", "1F9CF", [a("anlas", "işaretlerle anlaştım", 1), a("anlatama", "derdimi anlatamadım", -1)]),
  k("yalniz", "yalnız", "kisi", "1F9CD", [a("yalniz", "yalnızdım", -1), a("konusma", "kimseyle konuşmadım", -1), a("iyi", "yalnız kalmak iyi geldi", 1)]),

  // ---------------- duygular
  k("mutlu", "mutlu", "duygu", "1F60A", [a("mutlu", "mutluyum", 1), a("keyif", "keyfim yerinde", 1), a("guzel", "güzel bir gündü", 1)]),
  k("uzgun", "üzgün", "duygu", "1F622", [a("uzgun", "üzgünüm", -1), a("sikkin", "canım sıkkın", -1), a("agla", "ağladım", -1)]),
  k("yorgun", "yorgun", "duygu", "1F629", [a("yorgun", "yorgunum", -1), a("yoruldum", "çok yoruldum", -1), a("uyku", "uykum var", -1)]),
  k("sinirli", "sinirli", "duygu", "1F620", [a("sinirli", "sinirliyim", -1), a("kiz", "bir şeye çok kızdım", -1), a("sabir", "sabrım taştı", -1)]),
  k("heyecanli", "heyecanlı", "duygu", "1F929", [a("heyecan", "heyecanlıyım", 1), a("harika", "harika bir şey oldu", 1), a("bekle", "bir şeyi dört gözle bekliyorum", 1)]),
  k("kaygili", "kaygılı", "duygu", "1F61F", [a("kaygi", "kaygılıyım", -1), a("rahat", "içim rahat değil", -1), a("endise", "bir şey için endişeleniyorum", -1)]),
  k("sakin", "sakin", "duygu", "1F60C", [a("sakin", "sakinim", 1), a("huzur", "huzurluyum", 1), a("rahat", "rahat bir gündü", 1)]),
  k("saskin", "şaşkın", "duygu", "1F62E", [a("sasir", "şaşırdım"), a("beklenmedik", "beklemediğim bir şey oldu")]),
  k("asik", "aşık", "duygu", "1F60D", [a("asik", "aşığım", 1), a("bayil", "bir şeye bayıldım", 1)]),
  k("sikilmis", "sıkılmış", "duygu", "1F971", [a("sikil", "sıkıldım", -1), a("gecmedi", "gün geçmek bilmedi", -1)]),
  k("hasta", "hasta", "duygu", "1F912", [a("hasta", "hastayım", -1), a("iyi_degil", "kendimi iyi hissetmiyorum", -1), a("bas", "başım ağrıyor", -1)]),
  k("agiz", "ağzım kapalı", "duygu", "1F910", [a("sustum", "sustum"), a("soyleme", "bir şey söylemedim", -1)]),
  k("gurur", "gururlu", "duygu", "1F3C6", [a("basari", "bir başarı kazandım", 1), a("gurur", "kendimle gurur duyuyorum", 1)]),

  // ---------------- yaptıklarım
  k("calis", "çalışmak", "eylem", "1F4BC", [a("calis", "çalıştım"), a("cok_is", "çok iş vardı", -1), a("mesai", "mesaiye kaldım", -1)]),
  k("ders", "ders", "eylem", "1F4DA", [a("calis", "ders çalıştım"), a("sinav", "sınavım vardı", -1), a("git", "derse gittim")]),
  k("uyku", "uyumak", "eylem", "1F634", [a("uyu", "güzel uyudum", 1), a("uyuyama", "uyuyamadım", -1), a("gec", "geç kalktım")]),
  k("yemek", "yemek yemek", "eylem", "1F37D", [a("guzel", "güzel bir yemek yedim", 1), a("vakit", "yemek yemeye vakit bulamadım", -1), a("disari", "dışarıda yemek yedim", 1)]),
  k("spor", "spor", "eylem", "1F3C3", [a("yap", "spor yaptım", 1), a("kos", "koştum", 1), a("gidemedi", "spora gidemedim", -1)]),
  k("muzik", "müzik", "eylem", "1F3A7", [a("dinle", "müzik dinledim", 1), a("sarki", "bir şarkıya takıldım", 1)]),
  k("oyun", "oyun", "eylem", "1F3AE", [a("oyna", "oyun oynadım", 1), a("kazan", "oyunda kazandım", 1), a("kaybet", "oyunda kaybettim", -1)]),
  k("alisveris", "alışveriş", "eylem", "1F6CD", [a("yap", "alışveriş yaptım", 1), a("harca", "çok para harcadım", -1)]),
  k("yuruyus", "yürüyüş", "eylem", "1F6B6", [a("cik", "yürüyüşe çıktım", 1), a("cok", "çok yürüdüm")]),
  k("temizlik", "temizlik", "eylem", "1F9F9", [a("yap", "temizlik yaptım"), a("ev_isi", "ev işleriyle uğraştım", -1)]),
  k("telefon", "telefonla konuşmak", "eylem", "1F4DE", [a("konus", "telefonla konuştum"), a("uzun", "uzun bir telefon görüşmesi yaptım"), a("bekle", "önemli bir telefon bekledim", -1)]),
  k("yolculuk", "yolculuk", "eylem", "2708", [a("yap", "yolculuk yaptım", 1), a("tatil", "tatile çıktım", 1), a("yol", "yoldaydım")]),
  k("film", "film izlemek", "eylem", "1F3AC", [a("film", "film izledim", 1), a("dizi", "dizi izledim", 1)]),
  k("mutfak", "yemek yapmak", "eylem", "1F373", [a("yap", "yemek yaptım", 1), a("dene", "mutfakta yeni bir şey denedim", 1)]),
  k("okumak", "kitap okumak", "eylem", "1F4D6", [a("oku", "kitap okudum", 1), a("vakit", "okumaya vakit bulamadım", -1)]),
  k("beklemek", "beklemek", "eylem", "23F3", [a("bekle", "çok bekledim", -1), a("sira", "sıra bekledim", -1), a("haber", "bir haber bekliyorum")]),

  // ---------------- yerler
  k("ev", "ev", "yer", "1F3E0", [a("evde", "evdeydim"), a("dinlen", "evde dinlendim", 1), a("erken", "eve erken döndüm", 1)]),
  k("is", "iş yeri", "yer", "1F3E2", [a("iste", "işteydim"), a("git", "işe gittim"), a("uzun", "iş yerinde uzun bir gün geçirdim", -1)]),
  k("okul", "okul", "yer", "1F3EB", [a("okulda", "okuldaydım"), a("git", "okula gittim"), a("uzun", "okulda uzun bir gün geçirdim", -1)]),
  k("hastane", "hastane", "yer", "1F3E5", [a("git", "hastaneye gittim", -1), a("doktor", "doktora gittim"), a("ziyaret", "hastanede birini ziyaret ettim")]),
  k("park", "park", "yer", "1F333", [a("parkta", "parktaydım", 1), a("doga", "doğada vakit geçirdim", 1)]),
  k("deniz", "deniz", "yer", "1F30A", [a("kenar", "deniz kenarındaydım", 1), a("gir", "denize girdim", 1), a("izle", "denizi izledim", 1)]),
  k("trafik", "araba", "yer", "1F697", [a("trafik", "trafikte kaldım", -1), a("surus", "araba kullandım")]),
  k("otobus", "otobüs", "yer", "1F68C", [a("yolculuk", "otobüsle yolculuk ettim"), a("kacir", "otobüsü kaçırdım", -1)]),
  k("dunya", "dünya", "yer", "1F30D", [a("dusun", "dünyayı düşündüm"), a("uzak", "uzaklara gitmek istedim")]),
  k("sehir", "şehir", "yer", "1F3D9", [a("dolas", "şehirde dolaştım", 1), a("kalabalik", "şehrin kalabalığı yordu", -1)]),

  // ---------------- şeyler
  k("kahve", "kahve", "sey", "2615", [a("ic", "kahve içtim"), a("iyi", "kahve iyi geldi", 1), a("ihtiyac", "kahveye ihtiyacım var", -1)]),
  k("cay", "çay", "sey", "1F375", [a("ic", "çay içtim"), a("iyi", "çay iyi geldi", 1)]),
  k("tatli", "tatlı", "sey", "1F370", [a("ye", "tatlı yedim", 1), a("canim", "canım tatlı çekti")]),
  k("para", "para", "sey", "1F4B0", [a("kazan", "para kazandım", 1), a("sikinti", "para sıkıntısı çektim", -1), a("maas", "maaş günüydü", 1)]),
  k("hediye", "hediye", "sey", "1F381", [a("al", "hediye aldım", 1), a("ver", "birine hediye verdim", 1)]),
  k("cep", "cep telefonu", "sey", "1F4F1", [a("vakit", "telefonda çok vakit geçirdim", -1), a("bozuk", "telefonum bozuldu", -1), a("mesaj", "mesajlaştım")]),
  k("bilgisayar", "bilgisayar", "sey", "1F4BB", [a("basinda", "bilgisayar başındaydım"), a("kod", "kod yazdım"), a("bozuk", "bilgisayarım bozuldu", -1)]),
  k("ilac", "ilaç", "sey", "1F48A", [a("al", "ilaç aldım", -1), a("ic", "ilacımı içtim")]),
  k("su", "su", "sey", "1F4A7", [a("ic", "bol su içtim", 1), a("sus", "susadım", -1)]),
  k("terazi", "terazi", "sey", "2696", [a("karar", "kararsız kaldım"), a("denge", "dengemi buldum", 1)]),
  k("zincir", "zincir", "sey", "26D3", [a("bagli", "kendimi bağlı hissettim", -1), a("takil", "bir şeye takılıp kaldım", -1)]),
  k("gazete", "gazete", "sey", "1F4F0", [a("oku", "haberleri okudum"), a("sik", "haberler canımı sıktı", -1)]),
  k("goz", "göz", "sey", "1F441", [a("izle", "etrafı izledim"), a("dikkat", "her şeye dikkat ettim")]),
  k("tekerlekli", "tekerlekli sandalye", "sey", "1F9BD", [a("rampa", "rampa yoktu", -1), a("yardim", "yolda birine yardım ettim", 1)]),
  k("isitme", "işitme cihazı", "sey", "1F9BB", [a("duyma", "kimse beni duymadı", -1), a("dinle", "dikkatle dinledim", 1)]),
  k("baston", "beyaz baston", "sey", "1F9AF", [a("bulama", "yolumu bulamadım", -1), a("goster", "birine yol gösterdim", 1)]),
  k("cicek", "çiçek", "sey", "1F337", [a("al", "çiçek aldım", 1), a("sula", "çiçekleri suladım", 1)]),

  // ---------------- zaman ve hava
  k("sabah", "sabah", "zaman", "1F305", [a("sabah", "sabah"), a("beri", "sabahtan beri")], { tur: "onek", tek: "sabah erken kalktım" }),
  k("ogle", "öğle", "zaman", "1F55B", [a("ogle", "öğlen"), a("ara", "öğle arasında")], { tur: "onek", tek: "öğle arası kısa sürdü" }),
  k("aksam", "akşam", "zaman", "1F307", [a("aksam", "akşam"), a("ustu", "akşamüstü")], { tur: "onek", tek: "akşam oldu" }),
  k("gece", "gece", "zaman", "1F319", [a("gece", "gece"), a("gec", "gece geç saate kadar")], { tur: "onek", tek: "gece uzun sürdü" }),
  k("haftasonu", "hafta sonu", "zaman", "1F4C5", [a("hs", "hafta sonu"), a("bu", "bu hafta sonu")], { tur: "onek", tek: "hafta sonu geldi" }),
  k("gunesli", "güneşli", "zaman", "2600", [a("hava", "hava güneşliydi", 1), a("otur", "güneşte oturdum", 1)]),
  k("yagmur", "yağmurlu", "zaman", "1F327", [a("yagdi", "yağmur yağdı"), a("islan", "yağmurda ıslandım", -1)]),
  k("kar", "karlı", "zaman", "2744", [a("yagdi", "kar yağdı", 1), a("yuru", "karda yürüdüm", 1)]),
  k("soguk", "soğuk", "zaman", "1F976", [a("hava", "hava çok soğuktu", -1), a("usu", "üşüdüm", -1)]),
  k("sicak", "sıcak", "zaman", "1F975", [a("hava", "hava çok sıcaktı", -1), a("bunal", "sıcaktan bunaldım", -1)]),

  // ---------------- küçük sözler
  k("cok", "çok", "soz", "1F4AF", [a("cok", "çok")], { tur: "onek", tek: "her şey çok fazlaydı" }),
  k("ama", "ama", "soz", "2194", [a("ama", "ama")], { tur: "bag" }),
  k("cunku", "çünkü", "soz", "27A1", [a("cunku", "çünkü")], { tur: "bag" }),
  k("sonra", "sonra", "soz", "23ED", [a("sonra", "sonra")], { tur: "bag" }),
  k("degil", "hayır", "soz", "1F6AB", [a("iyi_degil", "hiç iyi değildi", -1), a("olmadi", "olmadı", -1), a("istemiyorum", "istemiyorum", -1)]),
  k("megafon", "megafon", "soz", "1F4E2", [a("duyur", "sesimi duyurmak istedim"), a("bagir", "bağırmak istedim", -1)]),
  k("evet", "evet", "soz", "2705", [a("iyi", "iyi gitti", 1), a("basardim", "başardım", 1), a("oldu", "oldu", 1)]),
  k("yardim", "yardım", "soz", "1F198", [a("ihtiyac", "yardıma ihtiyacım var", -1), a("ettim", "birine yardım ettim", 1)]),
  k("tesekkur", "teşekkür", "soz", "1F64F", [a("minnet", "minnettarım", 1), a("ettim", "birine teşekkür ettim", 1)]),
  k("soru", "soru", "soz", "2753", [a("bilmiyorum", "ne yapacağımı bilmiyorum", -1), a("soru", "aklımda bir soru var")]),
];

// Mesaj anlamları (genel temalar). Tek temalı kartlar Jev'e sorulmaz; duygu kartlarının teması mesajın tonudur.
const t = (id, metin) => ({ id, metin });
const MESAJLAR = {
  koyun: [t("sorgusuz", "sorgusuz takip"), t("suru", "sürü psikolojisi")],
  su: [t("kriz", "su krizi"), t("kuraklik", "kuraklık")],
  terazi: [t("adalet", "adalet"), t("adaletsizlik", "adaletsizlik")],
  agiz: [t("susturulmak", "susturulmak"), t("sansur", "sansür")],
  zincir: [t("ozgurluk", "özgürlüğün kısıtlanması"), t("baski", "baskı")],
  gazete: [t("basin", "basın özgürlüğü"), t("gundem", "gündem")],
  goz: [t("gozetim", "gözetim"), t("izlenmek", "izlenmek")],
  dunya: [t("kuresel", "küresel kriz"), t("siyaset", "dünya siyaseti")],
  megafon: [t("ses", "sesini duyurmak"), t("cagri", "çağrı")],
  kadin: [t("kadin", "bir kadın"), t("haklar", "kadın hakları")],
  erkek: [t("adam", "bir adam")],
  para: [t("haksiz", "haksız kazanç"), t("yolsuzluk", "yolsuzluk"), t("pahalilik", "pahalılık")],
  ev: [t("barinma", "barınma sorunu"), t("kira", "kira artışı")],
  sehir: [t("rant", "rant"), t("kentlesme", "plansız kentleşme")],
  is: [t("emek", "emek hakları"), t("issizlik", "işsizlik")],
  okul: [t("egitim", "eğitim hakkı"), t("sistem", "eğitim sistemi")],
  hastane: [t("saglik", "sağlık hakkı"), t("sistem", "sağlık sistemi")],
  ilac: [t("erisim", "ilaca erişim"), t("saglik", "sağlık hakkı")],
  cocuk: [t("haklar", "çocuk hakları")],
  hayvan: [t("haklar", "hayvan hakları"), t("sokak", "sokak hayvanları")],
  deniz: [t("goc", "göç"), t("kirlilik", "deniz kirliliği")],
  sicak: [t("iklim", "iklim krizi")],
  cicek: [t("anma", "anma"), t("baris", "barış")],
  cep: [t("gozetim", "gözetim"), t("sosyal", "sosyal medya")],
  beklemek: [t("gecikme", "geciken adalet"), t("bekleyis", "sonu gelmeyen bekleyiş")],
  soru: [t("hesap", "hesap sormak"), t("cevapsiz", "cevapsız sorular")],
  degil: [t("itiraz", "itiraz")],
  yardim: [t("cagri", "yardım çağrısı"), t("insani", "insani kriz")],
  tekerlekli: [t("erisim", "erişilebilirlik"), t("haklar", "engelli hakları")],
  isitme: [t("duyulmamak", "duyulmamak"), t("isitme", "işitme engelliler")],
  baston: [t("gorme", "görme engelliler"), t("erisim", "erişilebilirlik")],
  isaret: [t("isaret", "işaret dili"), t("anlasilmamak", "anlaşılmamak")],
  // duygular: mesajın tonu
  mutlu: [t("umut", "umut")],
  uzgun: [t("yas", "yas")],
  sinirli: [t("ofke", "öfke")],
  kaygili: [t("endise", "endişe")],
  yorgun: [t("bikkinlik", "bıkkınlık")],
  saskin: [t("saskinlik", "şaşkınlık")],
};
for (const kart of KARTLAR) kart.mesajlar = MESAJLAR[kart.id] || [];

export const KART = Object.fromEntries(KARTLAR.map((x) => [x.id, x]));
export const sembolYolu = (kart) => `/semboller/${kart.sembol}.svg`;
