<div align="center">

# 🧊 FROSTY

### GMS 冻结器与省电工具

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[功能](#功能) • [安装](#安装) • [使用方法](#使用方法) • [GMS 类别](#gms-类别) • [常见问题](#常见问题)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • [🇪🇸 Español](README.es.md)
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • [🇮🇩 Indonesia](README.id.md)
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • 🇨🇳 中文
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## 概述

Frosty 通过冻结并隔离 GMS、应用系统级 Doze 增强以及自动化息屏行为来优化电池续航。你可以通过 WebUI 配置所有内容。

## 功能

- **GMS 冻结**：在 8 个类别中禁用 GMS 服务。
- **GMS 隔离**：仅在设备锁定时以三个级别限制 Google 应用 (最低 / 中度 / 最高)
- **App Doze**：将任何应用从 Android 的 Doze 省电豁免名单中移除。选择应用、点按"应用"、重启一次即可。这里也支持选择 GMS。
- **Deep Doze**：设备锁定时所有应用的后台限制 (最低 / 中度 / 最高)
- **息屏优化**：禁用所选连接（Wi-Fi、蓝牙、数据、NFC、定位、传感器、面板低功耗模式），并在设备锁定设定时间后可选运行 RAM 清理器，解锁时恢复
- **禁用 Google 跟踪**：禁用 GMS 分析、Clearcut 遥测、Phenotype 轮询以及广告跟踪。
- **内核优化**：调度器、虚拟机 (VM)、网络和调试优化。
- **RAM 优化器**：ZRAM 自动调优、LMK/LMKD/PSI 阈值、OEM reclaim 禁用、VM 内存参数（中度 / 最高），可配置的 RAM 清理器。
- **系统 Props**：禁用调试属性以节省 RAM 和电池。
- **终止日志**：强制停止耗电的日志记录和调试进程。
- **省电模式调节器**：自定义 Android 内置省电模式处于活动状态时的行为，包括在其开启时保持最高刷新率的选项。
- **预设与外观**：安全 / 适中 / 极致 / 默认预设，19 种配色方案、玻璃样式、AMOLED 纯黑。

## 安装

**要求：** Android 9+，Magisk 20.4+ / KernelSU / APatch，Google Play 服务

1. 从 [Releases](https://github.com/Drsexo/Frosty/releases) 下载。
2. 通过您的 root 管理器安装。
3. 重启设备。
4. 打开 WebUI 启用相关功能。

> [!NOTE]
> Magisk 用户可以使用 [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) 来访问 WebUI。

> [!NOTE]
> 在 KernelSU/APatch 上，Frosty 会请求热安装。如果你的管理器支持，安装后刷新 WebUI 而非重启。如果出现异常请重启。Magisk 始终需要重启。

## GMS 类别

#### 安全禁用
| 类别 | 影响 |
|----------|--------|
| 📊 **遥测** | 无。停止广告、分析和跟踪。 |
| 🔄 **后台** | 自动更新可能会延迟。 |

#### 可能导致功能异常
| 类别 | 受影响功能 |
|----------|-------------|
| 📍 **定位** | 地图、导航、查找我的设备、位置共享 |
| 📡 **连接** | Chromecast、Quick Share、Fast Pair |
| ☁️ **云** | Google 登录、自动填充、密码、备份 |
| 💳 **支付** | Google Pay、NFC 非接触式支付 |
| ⌚ **可穿戴设备** | Wear OS、Google Fit、健身追踪 |
| 🎮 **游戏** | Play 游戏成就、排行榜、云存档 |

## GMS 隔离

仅限制 Google 应用（Play Services、Play Store、Android Auto 等）。解锁后一切都会恢复。

| 级别 | 作用 |
|-------|--------------|
| **最低** | 让 Google 辅助应用始终保持静默。推送和 Play Store 继续正常工作。 |
| **中度** | 还会在设备锁定 5 分钟期间让 Google 应用在后台休眠。 |
| **最高** | 还会在锁定时切断 Google 的网络，推送将等待解锁。与 Play Services 共享身份的应用也会被切断。 |

## Deep Doze 级别

所有级别都会重写 Doze 常量，并在 Android 13+ 上启用 JobScheduler flex-idle。限制跟随锁定状态而非屏幕状态。解锁会恢复所有更改。

- **最低**：较短的 Doze 超时和 `frequent` 待机桶。
- **中度**：锁定 5 分钟后运行 wakelock 终止器、强制 IDLE，应用移入 `rare` 桶。
- **最高**：相同，但使用 `restricted` 桶。还拒绝受限应用的 `WAKE_LOCK`，在锁定且息屏时阻止除默认拨号器外所有应用的传感器访问（包括抬起唤醒），并在应用时立即终止 wakelock。

## RAM 优化器

自动调优 ZRAM 压缩、LMK / LMKD / PSI 阈值、OEM reclaim 节点和 VM 内存参数。**最高**级别将 LMK 权重提高约 50-70%，并使用更积极的 LMKD/PSI 阈值。多任务配置文件 (性能 / 均衡 / 省电) 单独控制 ActivityManager 保持多少后台应用处于可即时恢复的就绪状态。
## 常见问题

**问：为什么我的通知会延迟？**
答：App Doze 和 Deep Doze 会限制后台活动。GMS/Firebase 本身默认在白名单中，因此推送送达不受影响，但第三方通讯应用仍需在 WebUI 中添加到 Deep Doze 白名单。GMS 隔离设为"中度"或"最高"级别时，也可能在设备锁定期间延迟推送。


**问：如果我在管理器中禁用模块而不是关闭功能会怎样？**  
答：Frosty 在下次启动时停止运行，但它已写入的设置（Doze 常量、待机桶、应用操作、系统设置）保持不变，其监视器继续运行直到重启。请先在 WebUI 中关闭功能，然后禁用模块。移除模块会在下次启动时运行 Frosty 的卸载还原。

**问：GMS Doze 去哪了？**
答：它现在属于 App Doze 的一部分。打开 App Doze 选择器并选择 GMS。

**问：Frosty 能与设备健康服务 (Device Health Services) / 自适应电池一起使用吗？**  
答：可以。无需禁用设备健康服务，也无需撤销其使用情况访问权限。Android 不允许预测性更改覆盖通过 root 设置的待机桶，因此两者不会冲突。

**问：App Doze 在 KernelSU/APatch 上需要元模块吗？**  
答：最好有，可以减少被检测到的次数。没有的话，Frosty 会自行 bind 挂载其 XML overlay。

**问：如果没有 Google Play 服务，这个模块还能用吗？**
答：内核优化、系统 Props、禁用模糊、终止日志、RAM 优化器和清理器、以及 Deep Doze 都可以正常工作。GMS 功能需要安装 GMS。

**问：安装后默认会启用什么功能吗？**
答：不会。默认情况下所有功能都是关闭的。请仅启用您需要的功能。

## 鸣谢

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [GMS 组件禁用脚本](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core) GMS 隔离的灵感来源
- [xizt158](https://github.com/xizt159) 感谢其多项高质量贡献

## 许可证

基于 **GPL v3** 许可，详见 [LICENSE](LICENSE)。
**Frosty** 的名称仅保留给官方发布版本。Fork 必须使用不同的名称，并明确声明它们是非官方的。原作者对非官方或修改版本造成的损坏不承担任何责任。
