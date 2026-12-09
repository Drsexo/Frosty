<div align="center">

# 🧊 FROSTY

### Pembeku GMS & Penghemat Baterai

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Fitur](#fitur) • [Instalasi](#instalasi) • [Penggunaan](#penggunaan) • [Kategori](#kategori-gms) • [FAQ](#faq)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)  
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • [🇪🇸 Español](README.es.md)  
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • 🇮🇩 Indonesia  
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)  
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## Gambaran Umum

Frosty mengoptimalkan masa pakai baterai dengan membekukan dan mengisolasi GMS, menerapkan peningkatan Doze di seluruh sistem, dan mengotomatiskan perilaku saat layar mati. Konfigurasikan semuanya melalui WebUI.

## Fitur

- **Pembekuan GMS**: Nonaktifkan layanan GMS di 8 kategori.
- **GMS Isolator**: Membatasi hanya aplikasi Google, dalam tiga tingkat, saat perangkat terkunci (Minimum / Moderat / Maksimum)
- **App Doze**: Hapus aplikasi apa pun dari daftar pengecualian penghematan daya Doze Android. Pilih aplikasi, ketuk "Terapkan", lalu reboot sekali. GMS juga dapat dipilih di sini.
- **Deep Doze**: Pembatasan latar belakang untuk semua aplikasi saat perangkat terkunci (Minimum / Moderat / Maksimum)
- **Pengoptimalan Layar Mati**: Menonaktifkan koneksi terpilih (Wi-Fi, Bluetooth, data, NFC, lokasi, sensor, mode daya rendah panel) dan secara opsional menjalankan pembersih RAM setelah perangkat terkunci untuk penundaan yang dapat dikonfigurasi, memulihkan semuanya saat tidak terkunci
- **Nonaktifkan Pelacakan Google**: Menonaktifkan analitik GMS, telemetri Clearcut, polling Phenotype, dan pelacakan iklan.
- **Penyesuaian Kernel**: Optimalisasi penjadwal (scheduler), VM, jaringan, dan debug.
- **Pengoptimal RAM**: Penalaan otomatis ZRAM, ambang batas LMK/LMKD/PSI, penonaktifan reclaim OEM, parameter memori VM (Moderat / Maksimum), pembersih RAM yang dapat dikonfigurasi.
- **System Props**: Menonaktifkan properti debug untuk menghemat RAM dan baterai.
- **Penghentian Log**: Menghentikan proses log dan debug yang menguras baterai.
- **Penyetel Penghemat Baterai**: Menyesuaikan apa yang dilakukan penghemat baterai bawaan Android saat aktif, termasuk opsi mempertahankan refresh rate maksimum selama aktif.
- **Preset & Tampilan**: Preset Aman / Sedang / Ekstrem / Bawaan, 19 palet warna, gaya kaca, hitam AMOLED.

## Instalasi

**Persyaratan:** Android 9+, Magisk 20.4+ / KernelSU / APatch, Layanan Google Play (GMS)

1. Unduh dari [Releases](https://github.com/Drsexo/Frosty/releases).
2. Instal melalui root manager Anda.
3. Mulai ulang (Reboot).
4. Buka WebUI untuk mengaktifkan fitur.

> [!NOTE]
> Pengguna Magisk dapat menggunakan [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) untuk mengakses WebUI.

> [!NOTE]
> Di KernelSU/APatch, Frosty meminta hot install. Jika manager Anda mendukungnya, muat ulang WebUI setelah menginstal alih-alih mulai ulang. Mulai ulang jika ada yang terlihat tidak beres. Magisk selalu memerlukan mulai ulang.

## Kategori GMS

#### Aman untuk Dinonaktifkan
| Kategori | Dampak |
|----------|--------|
| 📊 **Telemetri** | Tidak ada. Menghentikan iklan, analitik, pelacakan. |
| 🔄 **Latar Belakang** | Pembaruan otomatis mungkin tertunda. |

#### Dapat Mengganggu Fitur
| Kategori | Fitur yang Terpengaruh |
|----------|-------------|
| 📍 **Lokasi** | Maps, navigasi, Temukan Perangkat Saya, berbagi lokasi |
| 📡 **Konektivitas** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Cloud** | Login Google, Isi Otomatis, kata sandi, pencadangan |
| 💳 **Pembayaran** | Google Pay, pembayaran tanpa sentuh NFC |
| ⌚ **Wearables** | Wear OS, Google Fit, pelacak kebugaran |
| 🎮 **Game** | Pencapaian Play Game, papan peringkat, penyimpanan cloud |

## GMS Isolator

Membatasi hanya aplikasi Google (Play Services, Play Store, Android Auto, dan lainnya). Semuanya dipulihkan saat Anda membuka kunci.

| Tingkat | Apa yang dilakukan |
|-------|--------------|
| **Minimum** | Menjaga aplikasi pembantu Google tetap tenang sepanjang waktu. Push dan Play Store tetap berfungsi. |
| **Moderat** | Juga membiarkan aplikasi Google tidur di latar belakang selama perangkat terkunci 5 menit. |
| **Maksimum** | Juga memutus jaringan Google saat terkunci, sehingga push menunggu hingga Anda membuka kunci. Aplikasi yang berbagi identitas dengan Play Services juga diputus. |

## Tingkat Deep Doze

Semua tingkat menulis ulang konstanta Doze dan mengaktifkan flex-idle JobScheduler di Android 13+. Pembatasan mengikuti status kunci, bukan status layar. Membuka kunci memulihkan setiap perubahan.

- **Minimum**: timeout Doze lebih pendek dan bucket standby `frequent`.
- **Moderat**: setelah terkunci 5 menit, pembunuh wakelock berjalan, IDLE dipaksa, dan aplikasi berpindah ke bucket `rare`.
- **Maksimum**: sama dengan bucket `restricted`. Tambahan menolak `WAKE_LOCK` untuk aplikasi yang dibatasi, memblokir akses sensor (termasuk angkat-untuk-bangun) untuk setiap aplikasi kecuali dialer default saat terkunci dengan layar mati, dan membunuh wakelock segera saat diterapkan.

## Pengoptimal RAM

Menala otomatis kompresi ZRAM, ambang batas LMK / LMKD / PSI, node reclaim OEM, dan parameter memori VM. **Maksimum** meningkatkan bobot LMK ~50-70% dan menggunakan ambang batas LMKD/PSI yang lebih proaktif. Profil Multitasking (Performa / Seimbang / Hemat Daya) secara terpisah mengontrol berapa banyak aplikasi latar belakang yang disiapkan ActivityManager untuk dilanjutkan secara instan.
## FAQ

**T: Mengapa notifikasi saya tertunda?**  
J: App Doze dan Deep Doze membatasi aktivitas latar belakang. GMS/Firebase sendiri masuk daftar putih secara default sehingga pengiriman push tetap terjaga, tetapi aplikasi pesan pihak ketiga tetap perlu ditambahkan ke daftar putih Deep Doze di WebUI. GMS Isolator pada level Moderat atau Maksimum juga dapat menunda push saat perangkat terkunci.


**T: Apa yang terjadi jika saya menonaktifkan modul di manager alih-alih mematikan fitur?**  
J: Frosty berhenti berjalan pada boot berikutnya, tetapi pengaturan yang sudah ditulisnya (konstanta Doze, bucket standby, app ops, pengaturan sistem) tetap berlaku dan monitor terus berjalan sampai Anda mulai ulang. Matikan fitur di WebUI terlebih dahulu, lalu nonaktifkan modul. Menghapus modul menjalankan pengembalian uninstall Frosty pada boot berikutnya.

**T: Ke mana perginya GMS Doze?**  
J: Sekarang ini adalah bagian dari App Doze. Buka pemilih App Doze dan pilih GMS.

**T: Apakah Frosty berjalan berdampingan dengan Device Health Services / Adaptive Battery?**  
J: Ya. Anda tidak perlu menonaktifkan Device Health Services atau mencabut akses penggunaannya. Android tidak mengizinkan perubahan terprediksi menimpa bucket standby yang ditetapkan dari root, jadi keduanya tidak saling bertentangan.

**T: Apakah App Doze membutuhkan metamodule di KernelSU/APatch?**  
J: Sebaiknya ya, untuk lebih sedikit deteksi. Tanpa itu, Frosty melakukan bind mount overlay XML miliknya sendiri.

**T: Apakah ini berfungsi tanpa Layanan Google Play?**  
J: Penyesuaian Kernel, System Props, Nonaktifkan Blur, Penghentian Log, Pengoptimal dan Pembersih RAM, serta Deep Doze semuanya tetap berfungsi. Fitur GMS tentu saja memerlukan GMS.

**T: Apakah ada yang diaktifkan setelah instalasi?**  
J: Tidak. Semuanya dimatikan secara default. Aktifkan hanya fitur yang Anda butuhkan.

## Kredit

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [Skrip Menonaktifkan Komponen GMS](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core), inspirasi bagi GMS Isolator
- [xizt158](https://github.com/xizt159) untuk banyak kontribusi berkualitas

## Lisensi

Dilisensikan di bawah **GPL v3** lihat [LICENSE](LICENSE).  
Nama **Frosty** hanya diperuntukkan bagi rilis resmi. Fork harus menggunakan nama yang berbeda dan dengan jelas menyatakan bahwa itu tidak resmi. Penulis asli tidak bertanggung jawab atas kerusakan yang disebabkan oleh versi tidak resmi atau versi yang dimodifikasi.
