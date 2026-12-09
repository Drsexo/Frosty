#!/system/bin/sh
# Shared infrastructure for frosty.sh subscripts.

MODVER=$(grep "^version=" "$MODDIR/module.prop" 2>/dev/null | cut -d= -f2)

LOGDIR="$MODDIR/logs"
SERVICES_LOG="$LOGDIR/services.log"
RAM_LOG="$LOGDIR/ram.log"
MT_LOG="$LOGDIR/multitask.log"
TWEAKS_LOG="$LOGDIR/kernel_tweaks.log"
PROPS_LOG="$LOGDIR/props.log"
BS_LOG="$LOGDIR/battery_saver.log"

GMS_LIST="$MODDIR/config/gms_services.txt"
USER_PREFS="$MODDIR/config/user_prefs"
KERNEL_TWEAKS="$MODDIR/config/kernel_tweaks.txt"
KERNEL_BACKUP="$MODDIR/backup/kernel_values.txt"
RAM_TWEAKS="$MODDIR/config/ram_tweaks.txt"
RAM_BACKUP="$MODDIR/backup/ram_values.txt"
LOGS_BACKUP="$MODDIR/backup/logs_values.txt"
BSS_BACKUP="$MODDIR/backup/bss_values.txt"
LMKD_BACKUP="$MODDIR/backup/lmkd_values.txt"
DEVCFG_BACKUP="$MODDIR/backup/devcfg_values.txt"
DROPBOX_TAGS="$MODDIR/config/dropbox_tags.txt"
RAM_WL_FILE="$MODDIR/config/ram_clean_whitelist.txt"
_RAM_CLEAN_LOG="$LOGDIR/ram_clean.log"
_RAM_CLEAN_PID="$MODDIR/tmp/ram_clean.pid"
_RAM_CLEAN_STATUS="$MODDIR/tmp/ram_clean_status.json"
SYSPROP="$MODDIR/system.prop"
SYSPROP_OLD="$MODDIR/system.prop.old"

mkdir -p "$LOGDIR" "$MODDIR/config" "$MODDIR/tmp" "$MODDIR/backup"

log_service() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1" >> "$SERVICES_LOG"; }
log_ram()     { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1" >> "$RAM_LOG"; }
log_mt()      { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1" >> "$MT_LOG"; }
log_tweak()   { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1" >> "$TWEAKS_LOG"; }
log_props()   { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1" >> "$PROPS_LOG"; }

load_prefs() { [ -f "$USER_PREFS" ] && . "$USER_PREFS"; }

_bool() { [ "$1" = "1" ] && echo "true" || echo "false"; }

_PERSIST_BACKUP="$MODDIR/backup/persist_props.txt"

_set_prop() {
  case "$1" in
    persist.*)
      grep -q "^$1=" "$_PERSIST_BACKUP" 2>/dev/null || \
        printf '%s=%s\n' "$1" "$(getprop "$1")" >> "$_PERSIST_BACKUP"
      ;;
  esac
  if command -v resetprop >/dev/null 2>&1; then
    resetprop "$1" "$2"
    return $?
  fi
  case "$1" in
    ro.*) setprop "$1" "$2" >/dev/null 2>&1; return 1 ;;
  esac
  setprop "$1" "$2" 2>/dev/null
}

_del_prop() {
  local _orig="" _had=0
  if grep -q "^$1=" "$_PERSIST_BACKUP" 2>/dev/null; then
    _had=1
    _orig=$(grep "^$1=" "$_PERSIST_BACKUP" | cut -d= -f2-)
    grep -v "^$1=" "$_PERSIST_BACKUP" > "${_PERSIST_BACKUP}.tmp" 2>/dev/null
    mv -f "${_PERSIST_BACKUP}.tmp" "$_PERSIST_BACKUP"
  fi
  if command -v resetprop >/dev/null 2>&1; then
    if [ -n "$_orig" ]; then resetprop "$1" "$_orig"; else resetprop --delete "$1" 2>/dev/null; fi
  elif [ "$_had" = "1" ]; then
    setprop "$1" "$_orig" 2>/dev/null
  fi
  return 0
}

_devcfg_backup() {
  local _ns="$1" _key="$2"
  command -v device_config >/dev/null 2>&1 || return 0
  grep -qF "${_ns}.${_key}=" "$DEVCFG_BACKUP" 2>/dev/null && return
  local _cur
  _cur=$(device_config get "$_ns" "$_key" 2>/dev/null)
  mkdir -p "$(dirname "$DEVCFG_BACKUP")"
  printf '%s.%s=%s\n' "$_ns" "$_key" "$_cur" >> "$DEVCFG_BACKUP"
}

_devcfg_restore() {
  local _ns="$1" _key="$2"
  local _orig
  _orig=$(grep -F "${_ns}.${_key}=" "$DEVCFG_BACKUP" 2>/dev/null | cut -d= -f2-)
  if [ -n "$_orig" ] && [ "$_orig" != "null" ]; then
    device_config put "$_ns" "$_key" "$_orig" >/dev/null 2>&1
  else
    device_config delete "$_ns" "$_key" >/dev/null 2>&1
  fi
  if [ -f "$DEVCFG_BACKUP" ]; then
    grep -vF "${_ns}.${_key}=" "$DEVCFG_BACKUP" > "${DEVCFG_BACKUP}.tmp" 2>/dev/null
    mv -f "${DEVCFG_BACKUP}.tmp" "$DEVCFG_BACKUP" 2>/dev/null
  fi
}

_clamp_minutes() {
  local _n="$1"
  case "$_n" in ''|*[!0-9]*) echo "$2"; return ;; esac
  [ "${#_n}" -gt 4 ] && { echo 1440; return; }
  _n=$((10#$_n))
  [ "$_n" -lt 1 ] && _n=1
  [ "$_n" -gt 1440 ] && _n=1440
  echo "$_n"
}

_valid_pkg() {
  case "$1" in ''|*[!A-Za-z0-9_.]*|[!A-Za-z]*) return 1 ;; esac
  return 0
}
