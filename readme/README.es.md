<div align="center">

# 🧊 FROSTY

### Congelador de GMS y Ahorro de Batería

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Características](#características) • [Instalación](#instalación) • [Uso](#uso) • [Categorías](#categorías-gms) • [Preguntas Frecuentes](#preguntas-frecuentes)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • [🇫🇷 Français](README.fr.md) • [🇩🇪 Deutsch](README.de.md)  
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • 🇪🇸 Español  
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • [🇮🇩 Indonesia](README.id.md)  
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)  
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## Resumen

Frosty optimiza la duración de la batería congelando y aislando GMS, aplicando mejoras de Doze en todo el sistema y automatizando el comportamiento al apagar la pantalla. Configura todo a través de la WebUI.

## Características

- **Congelación de GMS**: Desactiva los servicios de GMS en 8 categorías.
- **Aislador de GMS**: Restringe solo las apps de Google, en tres niveles, mientras el dispositivo está bloqueado (Mínimo / Moderado / Máximo)
- **App Doze**: Elimina cualquier aplicación de la lista de exención de ahorro de energía de Doze de Android. Elige apps, toca "Aplicar" y reinicia una vez. GMS también se puede seleccionar aquí.
- **Deep Doze**: Restricciones en segundo plano para todas las apps mientras el dispositivo está bloqueado (Mínimo / Moderado / Máximo)
- **Optimización con Pantalla Apagada**: Desactiva las conexiones seleccionadas (Wi-Fi, Bluetooth, datos, NFC, ubicación, sensores, modo de bajo consumo del panel) y ejecuta opcionalmente el limpiador de RAM tras un retraso configurable de bloqueo del dispositivo, restaura todo al desbloquear
- **Deshabilitar Rastreo de Google**: Deshabilita los análisis de GMS, la telemetría Clearcut, los sondeos Phenotype y el rastreo de anuncios.
- **Ajustes del Kernel**: Optimizaciones del programador (scheduler), la máquina virtual (VM), red y depuración.
- **Optimizador de RAM**: Autoajuste de ZRAM, umbrales LMK/LMKD/PSI, desactivación de reclaim OEM, parámetros de memoria VM (Moderado / Máximo), limpiador de RAM configurable.
- **Props del Sistema**: Deshabilita las propiedades de depuración para ahorrar RAM y batería.
- **Terminación de Registros**: Detiene los procesos de depuración y registro que consumen batería.
- **Afinador de Ahorro de Batería**: Personaliza lo que hace el ahorro de batería incorporado en Android cuando está activo, incluida una opción para mantener la tasa de refresco máxima mientras está encendido.
- **Ajustes predefinidos y apariencia**: Ajustes predefinidos Seguro / Moderado / Extremo / De fábrica, 19 paletas de colores, estilos de cristal, negro AMOLED.

## Instalación

**Requisitos:** Android 9+, Magisk 20.4+ / KernelSU / APatch, Servicios de Google Play (GMS)

1. Descarga desde [Releases](https://github.com/Drsexo/Frosty/releases).
2. Instala a través de tu administrador root.
3. Reinicia el dispositivo.
4. Abre la WebUI para habilitar las características.

> [!NOTE]
> Los usuarios de Magisk pueden usar [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) para acceder a la WebUI.

> [!NOTE]
> En KernelSU/APatch, Frosty solicita una instalación en caliente. Si tu gestor lo soporta, actualiza la WebUI tras instalar en lugar de reiniciar. Reinicia si algo se ve extraño. Magisk siempre requiere reinicio.

## Categorías GMS

#### Seguro de deshabilitar
| Categoría | Impacto |
|----------|--------|
| 📊 **Telemetría** | Ninguno. Detiene anuncios, analíticas y rastreo. |
| 🔄 **Segundo Plano** | Las actualizaciones automáticas pueden retrasarse. |

#### Puede afectar funcionalidades
| Categoría | Funcionalidades afectadas |
|----------|-------------|
| 📍 **Ubicación** | Maps, navegación, Encontrar mi dispositivo, ubicación compartida |
| 📡 **Conectividad** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Nube** | Inicio de sesión de Google, Autocompletado, contraseñas, copias de seguridad |
| 💳 **Pagos** | Google Pay, pagos sin contacto NFC |
| ⌚ **Dispositivos Vestibles** | Wear OS, Google Fit, seguimiento de estado físico |
| 🎮 **Juegos** | Logros de Play Juegos, tablas de clasificación, partidas guardadas en la nube |

## Aislador de GMS

Restringe solo las apps de Google (Play Services, Play Store, Android Auto y otras). Todo se restaura al desbloquear.

| Nivel | Qué hace |
|-------|--------------|
| **Mínimo** | Mantiene las apps auxiliares de Google en silencio todo el tiempo. El push y Play Store siguen funcionando. |
| **Moderado** | También deja que las apps de Google duerman en segundo plano mientras el dispositivo lleva 5 minutos bloqueado. |
| **Máximo** | También corta la red de Google mientras está bloqueado, así que el push espera hasta que desbloquees. Las apps que comparten identidad con Play Services también se cortan. |

## Niveles de Deep Doze

Todos los niveles reescriben las constantes de Doze y activan flex-idle de JobScheduler en Android 13+. Las restricciones siguen el estado de bloqueo, no el estado de la pantalla. Desbloquear restaura todos los cambios.

- **Mínimo**: timeouts de Doze más cortos y el bucket de standby `frequent`.
- **Moderado**: tras 5 minutos bloqueado, se ejecuta un terminador de wakelocks, se fuerza IDLE y las apps pasan al bucket `rare`.
- **Máximo**: lo mismo con el bucket `restricted`. Además deniega `WAKE_LOCK` para apps restringidas, bloquea el acceso a sensores (incluido levantar para despertar) para todas las apps excepto el marcador predeterminado mientras está bloqueado con la pantalla apagada, y termina wakelocks inmediatamente al aplicar.

## Optimizador de RAM

Autoajusta la compresión ZRAM, los umbrales LMK / LMKD / PSI, los nodos de reclaim OEM y los parámetros de memoria VM. **Máximo** escala los pesos LMK ~50-70% hacia arriba y usa umbrales LMKD/PSI más proactivos. El Perfil de multitarea (Rendimiento / Equilibrado / Ahorro de energía) controla por separado cuántas aplicaciones en segundo plano mantiene ActivityManager listas para reanudarse al instante.
## Preguntas Frecuentes

**P: ¿Por qué se retrasan mis notificaciones?**  
R: App Doze y Deep Doze restringen la actividad en segundo plano. GMS/Firebase está en la lista blanca por defecto, por lo que el push sigue entregándose, pero las apps de mensajería de terceros aún hay que añadirlas a la lista blanca de Deep Doze en la WebUI. El Aislador de GMS en Moderado o Máximo también puede retrasar el push mientras el dispositivo está bloqueado.


**P: ¿Qué pasa si deshabilito el módulo en el gestor en lugar de apagar las funciones?**  
R: Frosty deja de funcionar en el próximo reinicio, pero las configuraciones que ya escribió (constantes de Doze, buckets de standby, app ops, ajustes del sistema) permanecen y sus monitores siguen funcionando hasta que reinicies. Apaga las funciones en la WebUI primero, luego deshabilita el módulo. Eliminar el módulo ejecuta la reversión de desinstalación de Frosty en el próximo reinicio.

**P: ¿A dónde fue GMS Doze?**  
R: Ahora es parte de App Doze. Abre el selector de App Doze y elige GMS.

**P: ¿Funciona Frosty junto a Device Health Services / Batería adaptativa?**  
R: Sí. No necesitas deshabilitar Device Health Services ni revocar su acceso de uso. Android no permite que los cambios predictivos anulen los buckets de standby establecidos desde root, así que no entran en conflicto.

**P: ¿Necesita App Doze un metamódulo en KernelSU/APatch?**  
R: Preferiblemente sí, para menos detecciones. Sin uno, Frosty monta con bind mounts sus overlays XML por sí mismo.

**P: ¿Funciona esto sin los Servicios de Google Play?**  
R: Los Ajustes del Kernel, los Props del Sistema, la Desactivación de Desenfoque, la Terminación de Registros, el Optimizador y Limpiador de RAM, y Deep Doze funcionan perfectamente. Las características de GMS requieren tener GMS instalado.

**P: ¿Se habilita algo después de la instalación?**  
R: No. Todo está apagado de forma predeterminada. Habilita solo lo que necesites.

## Créditos

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [Script de desactivación de componentes de GMS](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core), la inspiración del Aislador de GMS
- [xizt158](https://github.com/xizt159) por muchas contribuciones de calidad

## Licencia

Licenciado bajo **GPL v3**, consulta [LICENSE](LICENSE).  
El nombre **Frosty** está reservado exclusivamente para versiones oficiales. Los forks deben utilizar un nombre diferente y declarar claramente que no son oficiales. El autor original no asume ninguna responsabilidad por los daños causados por versiones no oficiales o modificadas.
