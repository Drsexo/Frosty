<div align="center">

# 🧊 FROSTY

### GMS無効化＆バッテリーセーバー

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[機能](#機能) • [インストール](#インストール) • [使い方](#使い方) • [GMSカテゴリー](#gmsカテゴリー) • [FAQ](#よくある質問-faq)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)  
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • [🇪🇸 Español](README.es.md)  
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • [🇮🇩 Indonesia](README.id.md)  
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)  
🇯🇵 日本語 • [🇸🇦 العربية](README.ar.md)

</div>

## 概要

Frostyは、GMSの凍結と隔離、システム全体のDoze機能の強化、画面オフ時の動作の自動化により、バッテリー寿命を最適化します。すべての設定はWebUIから行えます。

## 機能

- **GMSの凍結**: 8つのカテゴリーにわたってGMSサービスを無効化します。
- **GMSアイソレーター**: ロック中のGoogleアプリのみを3つのレベルで制限します (最小 / 中程度 / 最大)
- **App Doze**: AndroidのDoze省電力除外リストから任意のアプリを削除します。アプリを選び、「適用」をタップして、一度再起動します。GMSもここで選択できます。
- **Deep Doze**: デバイスがロックされている間、すべてのアプリに対するバックグラウンド制限 (最小 / 中程度 / 最大)
- **画面オフ時の最適化**: 選択した接続 (Wi-Fi、Bluetooth、データ、NFC、位置情報、センサー、パネル低電力モード) を無効化し、デバイスが設定可能な遅延時間ロックされた後にオプションでRAMクリーナーを実行します。ロック解除時に復元されます
- **Googleトラッキングを無効化**: GMSアナリティクス、Clearcutテレメトリ、Phenotypeポーリング、および広告トラッキングを無効にします。
- **カーネル調整**: スケジューラ、VM、ネットワーク、デバッグの最適化。
- **RAMオプティマイザー**: ZRAM自動チューニング、LMK/LMKD/PSIしきい値、OEM reclaim無効化、VMメモリパラメータ (中程度 / 最大)、設定可能なRAMクリーナー。
- **システムProps**: デバッグプロパティを無効にしてRAMとバッテリーを節約します。
- **ログの終了**: バッテリーを消費するログとデバッグプロセスを強制停止します。
- **バッテリーセーバーチューナー**: Androidに組み込まれているバッテリーセーバーがアクティブになった際の動作をカスタマイズします。有効中も最大リフレッシュレートを維持するオプションも含まれます。
- **プリセットと外観**: 安全 / 標準 / 極限 / デフォルトのプリセット、19種のカラーパレット、ガラススタイル、AMOLEDブラック。

## インストール

**要件:** Android 9以上、Magisk 20.4+ / KernelSU / APatch、Google Play 開発者サービス (GMS)

1. [Releases](https://github.com/Drsexo/Frosty/releases) からダウンロードします。
2. Rootマネージャー経由でインストールします。
3. 再起動します。
4. WebUIを開いて機能を有効にします。

> [!NOTE]
> Magiskユーザーは、[KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases)を使用してWebUIにアクセスできます。

> [!NOTE]
> KernelSU/APatchでは、Frostyはホットインストールを要求します。マネージャーが対応している場合、再起動せずにインストール後にWebUIを更新してください。異常があれば再起動してください。Magiskは常に再起動が必要です。

## GMSカテゴリー

#### 安全に無効化可能
| カテゴリー | 影響 |
|----------|--------|
| 📊 **テレメトリ** | なし。広告、アナリティクス、トラッキングを停止します。 |
| 🔄 **バックグラウンド** | 自動アップデートが遅れる場合があります。 |

#### 機能に支障をきたす可能性あり
| カテゴリー | 影響を受ける機能 |
|----------|-------------|
| 📍 **位置情報** | マップ、ナビゲーション、デバイスを探す、現在地の共有 |
| 📡 **接続性** | Chromecast、Quick Share、Fast Pair |
| ☁️ **クラウド** | Googleサインイン、自動入力、パスワード、バックアップ |
| 💳 **支払い** | Google Pay、NFC非接触決済 |
| ⌚ **ウェアラブル** | Wear OS、Google Fit、フィットネストラッキング |
| 🎮 **ゲーム** | Play ゲームの実績、リーダーボード、クラウドセーブ |

## GMSアイソレーター

Googleアプリのみを制限します（Play Services、Play Store、Android Autoなど）。ロック解除時にすべて復元されます。

| レベル | 内容 |
|-------|--------------|
| **最小** | Googleのヘルパーアプリを常に静音状態に保ちます。プッシュ通知とPlay Storeは引き続き動作します。 |
| **中程度** | また、デバイスが5分間ロックされている間、Googleアプリをバックグラウンドでスリープさせます。 |
| **最大** | ロック中はGoogleのネットワークも遮断するため、プッシュ通知はロック解除まで待機します。Play Servicesと同じIDを共有するアプリも遮断されます。 |

## Deep Doze レベル

すべてのレベルがDoze定数を書き換え、Android 13+でJobScheduler flex-idleを有効化します。制限は画面状態ではなくロック状態に追従します。ロック解除ですべての変更が復元されます。

- **最小**: より短いDozeタイムアウトと`frequent`スタンバイバケット。
- **中程度**: ロックから5分後、wakelockキラーが実行され、IDLEが強制され、アプリは`rare`バケットに移行します。
- **最大**: 同じ内容で`restricted`バケットになります。さらに制限されたアプリに対して`WAKE_LOCK`を拒否し、ロック中で画面オフの間、デフォルトの電話アプリを除くすべてのアプリのセンサーアクセス（持ち上げて起動を含む）をブロックし、適用時に即座にwakelockを終了します。

## RAMオプティマイザー

ZRAM圧縮、LMK / LMKD / PSIしきい値、OEM reclaimノード、VMメモリパラメータを自動チューニングします。**最大**はLMKウェイトを~50-70%引き上げ、よりプロアクティブなLMKD/PSIしきい値を使用します.マルチタスクプロファイル (パフォーマンス / バランス / 省電力) は、ActivityManagerが即座に再開できる状態で保持するバックグラウンドアプリの数を個別に制御します。
## よくある質問 (FAQ)

**Q: 通知が遅れるのはなぜですか？**  
A: App DozeとDeep Dozeはバックグラウンド活動を制限します。GMS/Firebase自体はデフォルトでホワイトリストに含まれるためプッシュ配信は維持されますが、サードパーティ製メッセージアプリはWebUIのDeep Dozeホワイトリストに追加する必要があります。GMSアイソレーターを中程度または最大に設定している場合も、ロック中はプッシュ通知が遅れることがあります。


**Q: 機能をオフにする代わりにマネージャーでモジュールを無効化するとどうなりますか？**  
A: Frostyは次回の起動時に動作を停止しますが、既に書き込まれた設定（Doze定数、スタンバイバケット、アプリ操作、システム設定）はそのまま残り、再起動するまでモニターは動作し続けます。まずWebUIで機能をオフにしてから、モジュールを無効化してください。モジュールを削除すると、次回の起動時にFrostyのアンインストール復元が実行されます。

**Q: GMS Dozeはどこへ行きましたか？**  
A: 現在はApp Dozeの一部です。App Dozeピッカーを開き、GMSを選択してください。

**Q: FrostyはDevice Health Services / アダプティブ バッテリーと併用できますか？**  
A: はい。Device Health Servicesを無効化したり、使用状況へのアクセスを取り消したりする必要はありません。Androidでは、rootから設定されたスタンバイバケットを予測による変更が上書きすることは許可されないため、両者が競合することはありません。

**Q: App DozeはKernelSU/APatchでメタモジュールが必要ですか？**  
A: 検出を減らすためには推奨です。なければ、Frostyが自身のXMLオーバーレイを自らバインドマウントします。

**Q: Google Play 開発者サービスがなくても機能しますか？**  
A: カーネル調整、システムProps、ブラー無効化、ログの終了、RAMオプティマイザー、およびDeep Dozeはすべて機能します。GMS機能は当然GMSを必要とします。

**Q: インストール後にデフォルトで有効になっているものはありますか？**  
A: いいえ。デフォルトではすべてオフになっています。必要なものだけを有効にしてください。

## クレジット

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [GMS Component Disable Script](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core) GMSアイソレーターの着想源
- [xizt158](https://github.com/xizt159) 多くの品質の高い貢献に対して

## ライセンス

**GPL v3** の下でライセンスされています。[LICENSE](LICENSE) を参照してください。  
**Frosty** という名前は公式リリース専用に予約されています。フォーク(派生版)では異なる名前を使用し、非公式であることを明記する必要があります。原作者は、非公式バージョンまたは変更されたバージョンによって生じた損害について一切の責任を負いません。
