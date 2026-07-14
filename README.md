# Davranış Değerlendirme

Uygulamalı Davranış Analizi (**ABC modeli** — Antecedent / Behavior / Consequence) tabanlı, **bağımsız ve herhangi bir projeye entegre edilebilir** davranış değerlendirme modülü. Öğretmen/uzmanın sınıf içinde anlık davranış gözlemi kaydetmesini, gün sonunda bu gözlemleri A (öncül) ve C (sonuç) etiketleriyle yorumlamasını ve otomatik olarak RAM raporu metni üretmesini sağlar.

Kendi kendine yeten bir mini-uygulamadır: kendi SQLite veritabanı, kendi REST API'si ve kendi arayüzüyle çalışır. Herhangi bir host projenin veritabanına, oturum sistemine veya tasarım diline bağımlı değildir.

## İçerik

- **Hedef davranış tanımlama** — öğrenci başına, "sıklık" (çetele) veya "süre" (kronometre) ölçüm türüyle
- **Sınıf içi anlık veri girişi** — tam ekran, dokunmatik/mobil dostu, sesli ve titreşimli geri bildirimli arayüz
- **Gün sonu ABC yorumlama** — ham gözlemleri öncül/sonuç etiketleriyle kodlama
- **Otomatik davranış işlevi analizi** — kural tabanlı çıkarım motoru (Escape / Attention / Sensory / Tangible / Belirsiz)
- **RAM raporu üretimi** — sistemin ürettiği, doğrudan kopyalanıp yapıştırılabilir Türkçe rapor metni
- **REST API** — öğrenci/davranış/log CRUD'u herhangi bir dış sistemden HTTP ile yönetme

## Kurulum

Gereksinim: [Node.js](https://nodejs.org) 20+

```bash
npm install
npm run setup:local   # .env dosyasını ve veritabanını oluşturur
npm run dev           # http://localhost:3000
```

Üretim modu:

```bash
npm run build
npm run start
```

Sunucu yalnızca `127.0.0.1`'i dinler (yerel makine dışından erişilemez). Tüm veriler `prisma/dev.db` dosyasında saklanır.

## Herhangi bir projeye entegrasyon

Bu modül üç şekilde başka bir projeye takılabilir:

### 1. Bağımsız çalıştırıp iframe ile göm

Modülü kendi portunda çalıştırıp, host uygulamanızda bir `<iframe>` içine gömün:

```html
<iframe src="http://localhost:3000/davranis?studentId=..." style="width:100%;height:800px;border:0;"></iframe>
```

`/davranis/anlik?studentId=...` adresi tam ekran, mobil dokunmatik veri girişi ekranını açar.

### 2. REST API ile kendi arayüzünüzden yönetin

Modülün arayüzünü hiç kullanmadan, kendi backend'inizden/frontend'inizden HTTP istekleriyle veri okuyup yazabilirsiniz. Tüm uç noktalar CORS'a açıktır (`Access-Control-Allow-Origin: *`), dolayısıyla tarayıcıdan farklı bir origin'den de doğrudan çağrılabilir.

| Yöntem | Uç nokta | Açıklama |
|---|---|---|
| `GET` | `/api/students` | Tüm öğrencileri listeler |
| `POST` | `/api/students` | `{ firstName, lastName }` ile yeni öğrenci oluşturur |
| `GET` | `/api/students/:id` | Öğrenciyi, davranışlarını ve gözlem kayıtlarını döndürür |
| `PATCH` | `/api/students/:id` | Öğrenci bilgisini günceller |
| `DELETE` | `/api/students/:id` | Öğrenciyi ve bağlı tüm kayıtları siler |
| `GET` | `/api/students/:id/behaviors` | Öğrencinin hedef davranışlarını listeler |
| `POST` | `/api/students/:id/behaviors` | `{ name, trackingType }` ile yeni davranış tanımlar (`trackingType`: `"frequency"` \| `"duration"`) |
| `PATCH` | `/api/behaviors/:id` | Davranışı günceller |
| `DELETE` | `/api/behaviors/:id` | Davranışı ve bağlı log kayıtlarını siler |
| `POST` | `/api/abc/log` | Ham (etiketlenmemiş) gözlem kaydı oluşturur |
| `PATCH` | `/api/abc/log/:id` | Kaydı A/C etiketleriyle yorumlar (davranış işlevini otomatik hesaplar) |
| `DELETE` | `/api/abc/log/:id` | Gözlem kaydını siler |
| `GET` | `/api/students/:id/report` | RAM raporu metnini ve analiz özetini JSON olarak döndürür (`?behaviorId=` ile filtrelenebilir) |

Örnek — yeni bir gözlem kaydı oluşturma:

```bash
curl -X POST http://localhost:3000/api/abc/log \
  -H "Content-Type: application/json" \
  -d '{"studentId":"...","behaviorId":"...","frequency":1,"durationSeconds":0}'
```

Örnek — rapor çekme:

```bash
curl http://localhost:3000/api/students/STUDENT_ID/report
```

> Not: API'nin herhangi bir kimlik doğrulaması yoktur (yerel/tek-kullanıcılı bir araç olarak tasarlanmıştır). Ağ üzerinden dışa açacaksanız kendi kimlik doğrulama/ters proxy katmanınızı eklemeniz gerekir.

### 3. Çekirdek analiz mantığını doğrudan kullanın

`src/lib/abc-engine.ts` dış bağımlılığı olmayan, saf TypeScript fonksiyonlarından oluşur (Prisma, React veya Next.js'e bağımlı değildir). Kendi veritabanınız/arayüzünüz varsa bu dosyayı doğrudan projenize kopyalayıp yalnızca analiz motorunu kullanabilirsiniz:

```ts
import { analyzeAbcLogs, inferBehaviorFunction } from "./abc-engine";

const report = analyzeAbcLogs("Sınıftan Kaçma", [
  { durationSeconds: 0, frequency: 1, antecedentTag: "Yonerge_Verilmesi", consequenceTag: "Duyusal_Rahatlama" },
]);
```

## Veri modeli

Üç Prisma modeli (`prisma/schema.prisma`):

- **`Student`** — davranışı izlenen kişi (ad/soyad)
- **`StudentBehavior`** — öğrenciye tanımlı hedef davranış (ad + ölçüm türü)
- **`AbcLog`** — tek bir gözlem kaydı (zaman, süre/sıklık, öncül/sonuç etiketleri, çıkarılan işlev ve güven skoru)

Host projenize entegre ederken kendi "kişi" tablonuzla köprü kurmak isterseniz `Student` modeline bir `externalId` alanı ekleyip kendi sisteminizdeki kayıtla eşleştirebilirsiniz.

## Test

```bash
npm run test
```

`src/lib/abc-engine.ts` içindeki kural tabanlı çıkarım motoru ve rapor üretimi birim testleriyle kapsanmıştır.

## Lisans

Bu proje [MIT lisansı](LICENSE) ile yayınlanmıştır — özgürce kullanabilir, değiştirebilir ve dağıtabilirsiniz.

## Kaynak

Bu modül, [Specia](https://github.com/rootayb/specia-open) BEP/Değerlendirme platformunun Davranış Değerlendirmesi (ABC) bölümünden ayrıştırılarak bağımsız, entegre edilebilir bir modül haline getirilmiştir.
