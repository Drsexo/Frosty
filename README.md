<div align="center">

# 🧊 FROSTY

### GMS Freezer & Battery Saver

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Features](#features) • [Installation](#installation) • [Usage](#usage) • [Categories](#gms-categories) • [FAQ](#faq)

---

🇬🇧 English • [🇫🇷 Français](readme/README.fr.md) • [🇩🇪 Deutsch](readme/README.de.md)  
[🇵🇱 Polski](readme/README.pl.md) • [🇮🇹 Italiano](readme/README.it.md) • [🇪🇸 Español](readme/README.es.md)  
[🇧🇷 Português](readme/README.pt-BR.md) • [🇹🇷 Türkçe](readme/README.tr.md) • [🇮🇩 Indonesia](readme/README.id.md)  
[🇷🇺 Русский](readme/README.ru.md) • [🇺🇦 Українська](readme/README.uk.md) • [🇨🇳 中文](readme/README.zh-CN.md)  
[🇯🇵 日本語](readme/README.ja.md) • [🇸🇦 العربية](readme/README.ar.md)

</div>

<div align="center">
<img src="readme/images/en.png" width="600">
</div>

## Overview

Frosty optimizes battery life by freezing and isolating GMS, applying system-wide doze enhancements, and automating screen-off behavior. Configure everything through the WebUI.

## Features

- **GMS Freezing**: Disable GMS services across 8 categories
- **GMS Isolator**: Restrict Google apps only, in three levels, while the device is locked (Minimum / Moderate / Maximum)
- **App Doze**: Remove any app from Android's Doze power-save exemption list. Pick apps, press Apply, reboot once. GMS is selectable here too
- **Deep Doze**: Background restrictions for all apps while the device is locked (Minimum / Moderate / Maximum)
- **Screen Off Optimization**: Disable selected connections (Wi-Fi, Bluetooth, data, NFC, location, sensors, panel low-power mode) and optionally run the RAM cleaner after the device has been locked for a configurable delay, restores on unlock
- **Kill Google Tracking**: Disables GMS analytics, Clearcut telemetry, Phenotype polling, and ad tracking
- **Kernel Tweaks**: Scheduler, VM, network, and debug optimizations
- **RAM Optimizer**: ZRAM auto-tuning, LMK/LMKD/PSI thresholds, OEM reclaim disabling, VM memory params (Moderate / Maximum), configurable RAM Cleaner, Multitasking Profile (Performance / Balanced / Power Saving)
- **System Props**: Disable debug properties to save RAM and battery
- **Log Killing**: Stop battery-draining log and debug processes
- **Battery Saver Tuner**: Customize what Android's built-in battery saver does when active, including an option to keep max refresh rate while it's on
- **Presets & Appearance**: Safe / Moderate / Extreme / Stock presets, 19 color palettes, glass styles, AMOLED black.

## Installation

**Requirements:** Android 9+, Magisk 20.4+ / KernelSU / APatch, Google Play Services

1. Download from [Releases](https://github.com/Drsexo/Frosty/releases)
2. Install via your root manager
3. Reboot
4. Open the WebUI to enable features

> [!NOTE]
> Magisk users can use [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) to access the WebUI.

> [!NOTE]
> On KernelSU/APatch, Frosty requests a hot install. If your manager supports it, refresh the WebUI after installing instead of rebooting. Reboot if anything looks off. Magisk always requires a reboot.

## GMS Categories

#### Safe to Disable
| Category | Impact |
|----------|--------|
| 📊 **Telemetry** | None. Stops ads, analytics, tracking. |
| 🔄 **Background** | Auto-updates may be delayed. |

#### May Break Features
| Category | What Breaks |
|----------|-------------|
| 📍 **Location** | Maps, navigation, Find My Device, location sharing |
| 📡 **Connectivity** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Cloud** | Google Sign-in, Autofill, passwords, backup |
| 💳 **Payments** | Google Pay, NFC tap-to-pay |
| ⌚ **Wearables** | Wear OS, Google Fit, fitness tracking |
| 🎮 **Games** | Play Games achievements, leaderboards, cloud saves |

## GMS Isolator

Limits Google apps only (Play Services, Play Store, Android Auto and other. Everything is restored on unlock.

| Level | What it does |
|-------|--------------|
| **Minimum** | Keeps Google helper apps quiet all the time. Push and Play Store keep working. |
| **Moderate** | Also lets Google apps sleep in the background while the device is locked for 5 minutes. |
| **Maximum** | Also cuts Google's network while locked, so push waits until you unlock. Apps that share an identity with Play Services are cut too. |

## Deep Doze Levels

All levels rewrite Doze constants and enable JobScheduler flex-idle on Android 13+. Restrictions follow lock state not screen state. Unlocking restores every change.

- **Minimum**: shorter Doze timeouts and the `frequent` standby bucket.
- **Moderate**: after 5 minutes locked, a wakelock killer runs, IDLE is forced and apps move to the `rare` bucket.
- **Maximum**: same with the `restricted` bucket. Also denies `WAKE_LOCK` for restricted apps, blocks sensor access (including lift-to-wake) for every app except the default dialer while locked with the screen off, and kills wakelocks immediately on apply.

## RAM Optimizer

Auto-tunes ZRAM compression, LMK / LMKD / PSI thresholds, OEM reclaim nodes, and VM memory params. **Maximum** scales LMK weights up ~50-70% and uses more proactive LMKD/PSI thresholds. Multitasking Profile (Performance / Balanced / Power Saving) separately controls how many background apps ActivityManager keeps ready to resume instantly.

## FAQ

**Q: Why are my notifications delayed?**  
A: App Doze and Deep Doze restrict background activity. GMS/Firebase itself is whitelisted by default so push delivery stays intact, but third-party messaging apps still need to be added to the Deep Doze whitelist in the WebUI. GMS Isolator at Moderate or Maximum can also delay push while the device is locked.

**Q: What happens if I disable the module in the manager instead of turning features off?**  
A: Frosty stops running at the next boot, but settings it already wrote (Doze constants, standby buckets, app ops, system settings) stay in place and its monitors keep running until you reboot. Turn the features off in the WebUI first, then disable the module. Removing the module runs Frosty's uninstall revert at the next boot.

**Q: Where did GMS Doze go?**  
A: It's now part of App Doze. Open the App Doze picker and select GMS.

**Q: Does Frosty work alongside Device Health Services / Adaptive Battery?**  
A: Yes. You don't need to disable Device Health Services or revoke its usage access. Android doesn't let predicted changes override standby buckets set from root, so the two don't fight.

**Q: Does App Doze need a metamodule on KernelSU/APatch?**  
A: Preferably yes for less detections. Without one, Frosty bind mounts its XML overlays itself.

**Q: Does this work without Google Play Services?**  
A: Kernel Tweaks, System Props, Blur Disable, Log Killing, RAM Optimizer and Cleaner, and Deep Doze all work. GMS features require GMS.

**Q: Is anything enabled after install?**  
A: No. Everything is off by default. Enable only what you need.

## Credits

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [GMS Component Disable Script](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core) the inspiration for GMS Isolator
- [xizt158](https://github.com/xizt159) for many quality contributions

## License

Licensed under **GPL v3** see [LICENSE](LICENSE).  
The name **Frosty** is reserved for official releases only. Forks must use a different name and clearly state they are unofficial. The original author takes no responsibility for damage caused by unofficial or modified versions.