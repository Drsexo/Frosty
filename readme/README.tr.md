<div align="center">

# 🧊 FROSTY

### GMS Dondurucu ve Pil Tasarrufu

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Özellikler](#özellikler) • [Kurulum](#kurulum) • [Kullanım](#kullanım) • [Kategoriler](#gms-kategorileri) • [SSS](#sss)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • [🇪🇸 Español](README.es.md)
[🇧🇷 Português](README.pt-BR.md) • 🇹🇷 Türkçe • [🇮🇩 Indonesia](README.id.md)
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## Genel Bakış

Frosty, GMS'yi dondurarak ve izole ederek, sistem genelinde Doze iyileştirmeleri uygulayarak ve ekran kapalı davranışını otomatikleştirerek pil ömrünü optimize eder. Her şeyi WebUI üzerinden yapılandırabilirsiniz.

## Özellikler

- **GMS Dondurma**: 8 kategori genelinde GMS hizmetlerini devre dışı bırakın.
- **GMS İzolatörü**: Yalnızca Google uygulamalarını kısıtlar, üç seviyede, cihaz kilitliyken (Minimum / Orta / Maksimum)
- **App Doze**: İstediğiniz herhangi bir uygulamayı Android'in Doze güç tasarrufu istisna listesinden çıkarın. Uygulamaları seçin, "Uygula"ya dokunun ve bir kez yeniden başlatın. GMS de buradan seçilebilir.
- **Deep Doze**: Cihaz kilitliyken tüm uygulamalar için arka plan kısıtlamaları (Minimum / Orta / Maksimum)
- **Ekran Kapalı Optimizasyonu**: Seçili bağlantıları (Wi-Fi, Bluetooth, veri, NFC, konum, sensörler, panel düşük güç modu) devre dışı bırakır ve cihaz yapılandırılabilir bir süre boyunca kilitli kaldıktan sonra isteğe bağlı olarak RAM temizleyiciyi çalıştırır, kilit açıldığında geri yükler
- **Google İzlemeyi Devre Dışı Bırakma**: GMS analizlerini, Clearcut telemetrisini, Phenotype sorgulamalarını ve reklam izlemeyi devre dışı bırakır.
- **Çekirdek (Kernel) Ayarları**: Zamanlayıcı (scheduler), VM, ağ ve hata ayıklama optimizasyonları.
- **RAM İyileştirici**: ZRAM otomatik ayarı, LMK/LMKD/PSI eşikleri, OEM reclaim devre dışı bırakma, VM bellek parametreleri (Orta / Maksimum), yapılandırılabilir RAM Temizleyici.
- **Sistem Props**: RAM ve pilden tasarruf etmek için hata ayıklama (debug) özelliklerini devre dışı bırakın.
- **Günlükleri Sonlandırma**: Pili tüketen günlük (log) ve hata ayıklama işlemlerini zorla durdurun.
- **Pil Tasarrufu Ayarlayıcı**: Etkinken Android'in yerleşik pil tasarrufunun ne yapacağını özelleştirin; açıkken maksimum yenileme hızını koruma seçeneği dahil.
- **Hazır Ayarlar ve Görünüm**: Güvenli / Orta / Aşırı / Fabrika Ayarı hazır ayarlar, 19 renk paleti, cam stilleri, AMOLED siyah.

## Kurulum

**Gereksinimler:** Android 9+, Magisk 20.4+ / KernelSU / APatch, Google Play Hizmetleri

1. [Releases](https://github.com/Drsexo/Frosty/releases) sayfasından indirin.
2. Root yöneticiniz aracılığıyla kurun.
3. Yeniden başlatın.
4. Özellikleri etkinleştirmek için WebUI'yi açın.

> [!NOTE]
> Magisk kullanıcıları WebUI'ye erişmek için [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) kullanabilir.

> [!NOTE]
> KernelSU/APatch üzerinde Frosty sıcak kurulum ister. Yöneticiniz destekliyorsa, yeniden başlatmak yerine kurulumdan sonra WebUI'yi yenileyin. Bir şeyler ters görünüyorsa yeniden başlatın. Magisk her zaman yeniden başlatma gerektirir.

## GMS Kategorileri

#### Devre Dışı Bırakmak Güvenli
| Kategori | Etki |
|----------|--------|
| 📊 **Telemetri** | Yok. Reklamları, analizleri ve izlemeyi durdurur. |
| 🔄 **Arka Plan** | Otomatik güncellemeler gecikebilir. |

#### Özellikleri Bozabilir
| Kategori | Bozulan Özellikler |
|----------|-------------|
| 📍 **Konum** | Haritalar, navigasyon, Cihazımı Bul, konum paylaşımı |
| 📡 **Bağlantı** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Bulut** | Google ile oturum açma, Otomatik doldurma, şifreler, yedekleme |
| 💳 **Ödemeler** | Google Pay, NFC temassız ödeme |
| ⌚ **Giyilebilir Cihazlar** | Wear OS, Google Fit, fitness takibi |
| 🎮 **Oyunlar** | Play Oyunlar başarımları, skor tabloları, bulut kayıtları |

## GMS İzolatörü

Yalnızca Google uygulamalarını kısıtlar (Play Services, Play Store, Android Auto ve diğerleri). Kilit açıldığında her şey geri yüklenir.

| Seviye | Ne yapar |
|-------|--------------|
| **Minimum** | Google yardımcı uygulamalarını her zaman sessiz tutar. Push ve Play Store çalışmaya devam eder. |
| **Orta** | Cihaz 5 dakika boyunca kilitliyken Google uygulamalarının arka planda uyumasına da izin verir. |
| **Maksimum** | Kilitliyken Google'ın ağını da keser, bu yüzden push kilit açılana kadar bekler. Play Services ile aynı kimliği paylaşan uygulamalar da kesilir. |

## Deep Doze Seviyeleri

Her seviye Doze sabitlerini yeniden yazar ve Android 13+ üzerinde JobScheduler flex-idle'ı etkinleştirir. Kısıtlamalar ekran durumunu değil kilit durumunu izler. Kilidi açmak her değişikliği geri yükler.

- **Minimum**: daha kısa Doze zaman aşımları ve `frequent` standby bucket'ı.
- **Orta**: 5 dakika kilitli kaldıktan sonra bir wakelock sonlandırıcı çalışır, IDLE zorlanır ve uygulamalar `rare` bucket'ına geçer.
- **Maksimum**: aynısı `restricted` bucket'ı ile. Ayrıca kısıtlı uygulamalar için `WAKE_LOCK`'u reddeder, kilitliyken ve ekran kapalıyken varsayılan telefon uygulaması hariç her uygulama için sensör erişimini (kaldır-uyandır dahil) engeller ve uygulama sırasında wakelock'ları anında sonlandırır.

## RAM İyileştirici

ZRAM sıkıştırmasını, LMK / LMKD / PSI eşiklerini, OEM reclaim düğümlerini ve VM bellek parametrelerini otomatik olarak ayarlar. **Maksimum** LMK ağırlıklarını ~%50-70 yukarı ölçekler ve daha proaktif LMKD/PSI eşikleri kullanır. Çoklu görev profili (Performans / Dengeli / Güç Tasarrufu), ActivityManager'ın anında devam ettirmeye hazır tuttuğu arka plan uygulamalarının sayısını ayrı olarak kontrol eder.
## SSS

**S: Bildirimlerim neden gecikiyor?**
C: App Doze ve Deep Doze arka plan etkinliğini kısıtlar. GMS/Firebase'in kendisi varsayılan olarak beyaz listededir, bu yüzden push teslimatı bozulmaz; ancak üçüncü taraf mesajlaşma uygulamalarının WebUI'deki Deep Doze beyaz listesine eklenmesi yine gerekir. GMS İzolatörü, Orta veya Maksimum seviyedeyken cihaz kilitliyken push'u da geciktirebilir.


**S: Özellikleri kapatmak yerine modülü yöneticide devre dışı bırakırsam ne olur?**  
C: Frosty bir sonraki önyüklemede çalışmayı durdurur, ancak halihazırda yazdığı ayarlar (Doze sabitleri, standby bucket'ları, app ops, sistem ayarları) yerinde kalır ve monitörleri yeniden başlatana kadar çalışmaya devam eder. Önce WebUI'de özellikleri kapatın, sonra modülü devre dışı bırakın. Modülü kaldırmak Frosty'nin kaldırma geri almasını bir sonraki önyüklemede çalıştırır.

**S: GMS Doze nereye gitti?**
C: Artık App Doze'un bir parçası. App Doze seçiciyi açın ve GMS'i seçin.

**S: Frosty, Device Health Services / Adaptif Pil ile birlikte çalışır mı?**  
C: Evet. Device Health Services'i devre dışı bırakmanıza veya kullanım erişimini iptal etmenize gerek yok. Android, root'tan ayarlanan standby bucket'larının öngörülen değişiklikler tarafından geçersiz kılınmasına izin vermez, yani ikisi çakışmaz.

**S: App Doze, KernelSU/APatch üzerinde metamodül gerektirir mi?**  
C: Tercihen evet, daha az tespit için. Metamodül olmadan Frosty, XML overlay'lerini kendisi bind mount eder.

**S: Bu, Google Play Hizmetleri olmadan çalışır mı?**
C: Çekirdek Ayarları, Sistem Props, Bulanıklığı Devre Dışı Bırakma, Günlükleri Sonlandırma, RAM İyileştirici ve Temizleyici, ve Deep Doze sorunsuz çalışır. GMS özellikleri GMS gerektirir.

**S: Kurulumdan sonra herhangi bir şey etkinleştiriliyor mu?**
C: Hayır. Varsayılan olarak her şey kapalıdır. Yalnızca ihtiyacınız olanları etkinleştirin.

## Krediler

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [GMS Bileşeni Devre Dışı Bırakma Betiği](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core), GMS İzolatörü'nün ilham kaynağı
- [xizt158](https://github.com/xizt159) birçok kaliteli katkı için

## Lisans

**GPL v3** altında lisanslanmıştır, bkz. [LICENSE](LICENSE).
**Frosty** adı yalnızca resmi sürümler için ayrılmıştır. Fork (çatal) projeler farklı bir ad kullanmalı ve resmi olmadıklarını açıkça belirtmelidir. Orijinal yazar, resmi olmayan veya değiştirilmiş sürümlerin neden olduğu hasarlardan hiçbir sorumluluk kabul etmez.
