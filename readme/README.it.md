<div align="center">

# 🧊 FROSTY

### Congelatore GMS e Risparmio Energetico

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Funzionalità](#funzionalità) • [Installazione](#installazione) • [Utilizzo](#utilizzo) • [Categorie](#categorie-gms) • [FAQ](#faq)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)  
[🇵🇱 Polski](README.pl.md) • 🇮🇹 Italiano • [🇪🇸 Español](README.es.md)  
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • [🇮🇩 Indonesia](README.id.md)  
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)  
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## Panoramica

Frosty ottimizza la durata della batteria congelando e isolando i GMS, applicando miglioramenti di Doze a livello di sistema e automatizzando il comportamento a schermo spento. Configura tutto tramite la WebUI.

## Funzionalità

- **Congelamento GMS**: Disabilita i servizi GMS in 8 categorie.
- **Isolatore GMS**: Limita solo le app di Google, in tre livelli, mentre il dispositivo è bloccato (Minimo / Moderato / Massimo)
- **App Doze**: Rimuove qualsiasi app dall'elenco delle eccezioni del risparmio energetico Doze di Android. Scegli le app, premi "Applica" e riavvia una volta. Anche i GMS possono essere selezionati qui.
- **Deep Doze**: Restrizioni in background per tutte le app mentre il dispositivo è bloccato (Minimo / Moderato / Massimo)
- **Ottimizzazione Schermo Spento**: Disabilita le connessioni selezionate (Wi-Fi, Bluetooth, dati, NFC, posizione, sensori, modalità basso consumo del pannello) ed esegue opzionalmente la pulizia RAM dopo che il dispositivo è rimasto bloccato per un ritardo configurabile, ripristina tutto allo sblocco
- **Disabilita Tracciamento Google**: Disabilita l'analisi GMS, la telemetria Clearcut, il polling Phenotype e il tracciamento degli annunci.
- **Tweak del Kernel**: Ottimizzazioni per scheduler, VM, rete e debug.
- **Ottimizzatore RAM**: Auto-tuning ZRAM, soglie LMK/LMKD/PSI, disabilitazione reclaim OEM, parametri memoria VM (Moderato / Massimo), pulitore RAM configurabile.
- **Proprietà di Sistema**: Disabilita le proprietà di debug per risparmiare RAM e batteria.
- **Terminazione Log**: Arresta i processi di log e di debug che consumano batteria.
- **Ottimizzatore Risparmio Energetico**: Personalizza il comportamento del risparmio energetico integrato di Android quando è attivo, inclusa un'opzione per mantenere la frequenza di aggiornamento massima mentre è attivo.
- **Preset e Aspetto**: preset Sicuro / Moderato / Estremo / Originale, 19 tavolozze colori, stili vetro, nero AMOLED.

## Installazione

**Requisiti:** Android 9+, Magisk 20.4+ / KernelSU / APatch, Google Play Services (GMS)

1. Scarica da [Releases](https://github.com/Drsexo/Frosty/releases).
2. Installa tramite il tuo gestore root.
3. Riavvia.
4. Apri la WebUI per abilitare le funzionalità.

> [!NOTE]
> Gli utenti Magisk possono utilizzare [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) per accedere alla WebUI.

> [!NOTE]
> Su KernelSU/APatch, Frosty richiede un'installazione a caldo. Se il tuo gestore la supporta, aggiorna la WebUI dopo l'installazione invece di riavviare. Riavvia se qualcosa sembra anomalo. Magisk richiede sempre un riavvio.

## Categorie GMS

#### Sicuro da disabilitare
| Categoria | Impatto |
|----------|--------|
| 📊 **Telemetria** | Nessuno. Ferma pubblicità, analisi, tracciamento. |
| 🔄 **Background** | Gli aggiornamenti automatici potrebbero essere ritardati. |

#### Potrebbe compromettere funzionalità
| Categoria | Funzionalità compromesse |
|----------|-------------|
| 📍 **Posizione** | Maps, navigazione, Trova il mio dispositivo, condivisione posizione |
| 📡 **Connettività** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Cloud** | Accesso Google, Autofill, password, backup |
| 💳 **Pagamenti** | Google Pay, pagamento contactless NFC |
| ⌚ **Indossabili** | Wear OS, Google Fit, tracciamento fitness |
| 🎮 **Giochi** | Obiettivi Play Giochi, classifiche, salvataggi in cloud |

## Isolatore GMS

Limita solo le app di Google (Play Services, Play Store, Android Auto e altre). Tutto viene ripristinato allo sblocco.

| Livello | Cosa fa |
|-------|--------------|
| **Minimo** | Mantiene le app di supporto di Google silenziose tutto il tempo. Push e Play Store continuano a funzionare. |
| **Moderato** | Consente anche alle app di Google di dormire in background mentre il dispositivo è bloccato da 5 minuti. |
| **Massimo** | Taglia anche la rete di Google durante il blocco, quindi il push attende finché non sblocchi. Anche le app che condividono un'identità con Play Services vengono tagliate. |

## Livelli Deep Doze

Tutti i livelli riscrivono le costanti Doze e attivano flex-idle di JobScheduler su Android 13+. Le restrizioni seguono lo stato di blocco, non lo stato dello schermo. Lo sblocco ripristina ogni modifica.

- **Minimo**: timeout Doze più brevi e il bucket di standby `frequent`.
- **Moderato**: dopo 5 minuti di blocco, viene eseguito un killer di wakelock, IDLE viene forzato e le app passano al bucket `rare`.
- **Massimo**: uguale ma con il bucket `restricted`. Nega inoltre `WAKE_LOCK` per le app limitate, blocca l'accesso ai sensori (incluso solleva-per-svegliare) per ogni app tranne il dialer predefinito mentre il dispositivo è bloccato con lo schermo spento, e termina i wakelock immediatamente all'applicazione.

## Ottimizzatore RAM

Auto-tiene la compressione ZRAM, le soglie LMK / LMKD / PSI, i nodi di reclaim OEM e i parametri di memoria VM. **Massimo** scala i pesi LMK di ~50-70% verso l'alto e usa soglie LMKD/PSI più proattive. Il Profilo multitasking (Prestazioni / Bilanciato / Risparmio energetico) controlla separatamente quante app in background l'ActivityManager mantiene pronte per riprendere istantaneamente.
## FAQ

**D: Perché le mie notifiche sono in ritardo?**  
R: App Doze e Deep Doze limitano l'attività in background. GMS/Firebase è in whitelist per impostazione predefinita, così la consegna push resta intatta, ma le app di messaggistica di terze parti vanno comunque aggiunte alla whitelist di Deep Doze nella WebUI. L'Isolatore GMS a Moderato o Massimo può inoltre ritardare il push mentre il dispositivo è bloccato.


**D: Cosa succede se disabilito il modulo nel gestore invece di spegnere le funzioni?**  
R: Frosty smette di funzionare al prossimo riavvio, ma le impostazioni che ha già scritto (costanti Doze, bucket di standby, app ops, impostazioni di sistema) restano attive e i suoi monitor continuano a funzionare finché non riavvii. Spegni prima le funzioni nella WebUI, poi disabilita il modulo. Rimuovere il modulo esegue la reversione di disinstallazione di Frosty al prossimo riavvio.

**D: Dov'è finito GMS Doze?**  
R: Ora fa parte di App Doze. Apri il selettore di App Doze e seleziona GMS.

**D: Frosty funziona insieme a Device Health Services / Batteria adattiva?**  
R: Sì. Non serve disabilitare Device Health Services né revocare il suo accesso all'utilizzo. Android non consente alle modifiche previste di sovrascrivere i bucket di standby impostati da root, quindi i due non vanno in conflitto.

**D: App Doze richiede un metamodulo su KernelSU/APatch?**  
R: Preferibilmente sì, per meno rilevamenti. Senza, Frosty esegue da solo il bind mount dei suoi overlay XML.

**D: Funziona senza Google Play Services?**  
R: I Tweak del Kernel, le Proprietà di Sistema, la Disabilitazione Sfocatura, la Terminazione Log, l'Ottimizzatore e Pulitore RAM, e Deep Doze funzionano tutti. Le funzionalità GMS richiedono i GMS.

**D: C'è qualcosa di abilitato dopo l'installazione?**  
R: No. Tutto è spento per impostazione predefinita. Abilita solo ciò di cui hai bisogno.

## Crediti

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [Script di disabilitazione componenti GMS](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core), l'ispirazione per l'Isolatore GMS
- [xizt158](https://github.com/xizt159) per molti contributi di qualità

## Licenza

Licenza **GPL v3** vedi [LICENSE](LICENSE).  
Il nome **Frosty** è riservato solo alle versioni ufficiali. I fork devono usare un nome diverso e dichiarare chiaramente che non sono ufficiali. L'autore originale non si assume alcuna responsabilità per danni causati da versioni non ufficiali o modificate.
