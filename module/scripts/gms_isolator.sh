#!/system/bin/sh
# Frosty - GMS Isolator

_d="${0%/*}"
[ -z "$_d" ] && _d="/data/adb/modules/Frosty/scripts"
MODDIR="${_d%/*}"
[ -z "$MODDIR" ] && MODDIR="/data/adb/modules/Frosty"
unset _d

LOGDIR="$MODDIR/logs"
GMSISO_LOG="$LOGDIR/gms_isolator.log"
USER_PREFS="$MODDIR/config/user_prefs"
PKG_LIST="$MODDIR/config/gms_isolator_pkgs.txt"
EXCLUDE_FILE="$MODDIR/config/gms_isolator_exclude.txt"
BASE_FILE="$MODDIR/backup/gms_isolator_base.txt"
LOCK_FILE="$MODDIR/tmp/gms_isolator_lock.txt"
MONITOR_PID_FILE="$MODDIR/tmp/gms_isolator_monitor.pid"
MONITOR_LOCKDIR="$MODDIR/tmp/gms_isolator_monitor.lock"
EVENT_PIPE="$MODDIR/tmp/gms_isolator_events.fifo"
PACKAGES_LIST="/data/system/packages.list"
FW_CHAIN="FROSTY_GMSISO"
LOCK_DELAY=300

ENABLE_GMS_ISOLATOR=0
GMS_ISOLATOR_LEVEL="minimum"
[ -f "$USER_PREFS" ] && . "$USER_PREFS"

. "$MODDIR/scripts/monitor_common.sh"

mkdir -p "$LOGDIR" "$MODDIR/tmp" "$MODDIR/backup"
log_gmsiso() { echo "[$(date '+%H:%M:%S')] $1" >> "$GMSISO_LOG"; }

_users() {
  local _u
  _u=$(pm list users 2>/dev/null | grep -o 'UserInfo{[0-9]*' | cut -d'{' -f2)
  echo "${_u:-0}"
}

_bnum() {
  case "$(echo "$1" | tr 'A-Z' 'a-z')" in
    ''|*[!a-z0-9_]*) echo 0 ;;
    active) echo 10 ;;
    working_set) echo 20 ;;
    frequent) echo 30 ;;
    rare) echo 40 ;;
    restricted) echo 45 ;;
    *[!0-9]*) echo 0 ;;
    *) echo "$1" ;;
  esac
}

_op_get() {
  local _m
  _m=$(appops get --user "$1" "$2" "$3" 2>/dev/null | head -n 1 | sed -n 's/^[A-Z_]*: \([a-z_]*\).*/\1/p')
  echo "${_m:-default}"
}

_op_set() {
  grep -qF "op|$2|$3|$4|" "$1" 2>/dev/null || echo "op|$2|$3|$4|$(_op_get "$2" "$3" "$4")|$5" >> "$1"
  appops set --user "$2" "$3" "$4" "$5" >/dev/null 2>&1
}

_bucket_get() {
  am get-standby-bucket --user "$1" "$2" 2>/dev/null | tail -1 | tr -d '[:space:]'
}

_bucket_set() {
  local _cur _tgt
  _cur=$(_bnum "$(_bucket_get "$2" "$3")")
  _tgt=$(_bnum "$4")
  [ "$_cur" -ge "$_tgt" ] && [ "$_cur" -gt 0 ] && return 0
  grep -qF "bucket|$2|$3|" "$1" 2>/dev/null || echo "bucket|$2|$3|$4|$(_bucket_get "$2" "$3")" >> "$1"
  am set-standby-bucket --user "$2" "$3" "$4" >/dev/null 2>&1
}

_restore_file() {
  local _f="$1" _k _u _p _key _orig _set _cur
  [ -f "$_f" ] || return 0
  while IFS='|' read -r _k _u _p _key _orig _set; do
    case "$_k" in
      op)
        [ "$(_op_get "$_u" "$_p" "$_key")" = "$_set" ] || continue
        case "$_orig" in
          allow|ignore|deny|foreground|errored) appops set --user "$_u" "$_p" "$_key" "$_orig" >/dev/null 2>&1 ;;
          *) appops set --user "$_u" "$_p" "$_key" default >/dev/null 2>&1 ;;
        esac
        ;;
      bucket)
        _cur=$(_bnum "$(_bucket_get "$_u" "$_p")")
        if [ "$_cur" = "$(_bnum "$_key")" ]; then
          am set-standby-bucket --user "$_u" "$_p" "${_orig:-active}" >/dev/null 2>&1
        fi
        ;;
    esac
  done < "$_f"
  rm -f "$_f"
}

_targets() {
  local _inst _p _t
  _inst=$(pm list packages 2>/dev/null | sed -n 's/^package://p' | tr -d '\r')
  [ -n "$_inst" ] || return 1
  while IFS='|' read -r _p _t; do
    case "$_p" in ''|'#'*) continue ;; esac
    printf '%s\n' "$_inst" | grep -qxF "$_p" || continue
    grep -qxF "$_p" "$EXCLUDE_FILE" 2>/dev/null && continue
    echo "$_p|$_t"
  done < "$PKG_LIST"
}

_fw_clear() {
  local _ipt _n
  for _ipt in iptables ip6tables; do
    command -v "$_ipt" >/dev/null 2>&1 || continue
    _n=0
    while [ "$_n" -lt 5 ] && "$_ipt" -w -D OUTPUT -j "$FW_CHAIN" 2>/dev/null; do
      _n=$((_n + 1))
    done
    "$_ipt" -w -F "$FW_CHAIN" 2>/dev/null
    "$_ipt" -w -X "$FW_CHAIN" 2>/dev/null
  done
  return 0
}

_fw_uids() {
  local _t _p _appid _sib _ok _u
  for _t in "$@"; do
    _p="${_t%%|*}"
    _appid=$(grep -m1 "^$_p " "$PACKAGES_LIST" 2>/dev/null | cut -d' ' -f2)
    case "$_appid" in ''|*[!0-9]*) continue ;; esac
    [ "$_appid" -ge 10000 ] && [ "$_appid" -lt 20000 ] || continue
    _ok=1
    for _sib in $(grep -E "^[^ ]+ $_appid " "$PACKAGES_LIST" 2>/dev/null | cut -d' ' -f1); do
      grep -q "^$_sib|" "$PKG_LIST" || { _ok=0; log_gmsiso "[SKIP] Network cut: uid $_appid is shared with $_sib"; break; }
    done
    [ "$_ok" = "1" ] || continue
    for _u in $(_users); do
      echo $((_u * 100000 + _appid))
    done
  done | sort -u
}

_fw_apply() {
  local _ipt _uid _n=0 _uids
  _uids=$(_fw_uids "$@")
  [ -n "$_uids" ] || { log_gmsiso "[SKIP] Network cut: no eligible uid"; return 1; }
  for _ipt in iptables ip6tables; do
    command -v "$_ipt" >/dev/null 2>&1 || continue
    "$_ipt" -w -N "$FW_CHAIN" 2>/dev/null || "$_ipt" -w -F "$FW_CHAIN" 2>/dev/null
    for _uid in $_uids; do
      "$_ipt" -w -A "$FW_CHAIN" -m owner --uid-owner "$_uid" ! -o lo -j DROP 2>/dev/null && _n=$((_n + 1))
    done
    "$_ipt" -w -C OUTPUT -j "$FW_CHAIN" 2>/dev/null || "$_ipt" -w -I OUTPUT 1 -j "$FW_CHAIN" 2>/dev/null
  done
  if [ "$_n" -eq 0 ]; then
    _fw_clear
    log_gmsiso "[WARN] Network cut unavailable (iptables owner match)"
    return 1
  fi
  log_gmsiso "[OK] Network cut for $(echo "$_uids" | wc -w) uid(s)"
}

_fw_ensure() {
  local _ipt
  for _ipt in iptables ip6tables; do
    command -v "$_ipt" >/dev/null 2>&1 || continue
    "$_ipt" -w -S "$FW_CHAIN" >/dev/null 2>&1 || continue
    "$_ipt" -w -C OUTPUT -j "$FW_CHAIN" 2>/dev/null || "$_ipt" -w -I OUTPUT 1 -j "$FW_CHAIN" 2>/dev/null
  done
}

_baseline_apply() {
  local _targets="$1" _t _p _tier _u
  for _t in $_targets; do
    _p="${_t%%|*}"
    _tier="${_t#*|}"
    [ "$_tier" = "aux" ] || continue
    for _u in $(_users); do
      _op_set "$BASE_FILE" "$_u" "$_p" RUN_ANY_IN_BACKGROUND ignore
      _bucket_set "$BASE_FILE" "$_u" "$_p" rare
    done
    sleep 0.1
  done
}

isolate() {
  local _targets _t _p _u _count=0
  _targets=$(_targets) || return 1
  [ -n "$_targets" ] || return 1
  for _t in $_targets; do
    _p="${_t%%|*}"
    for _u in $(_users); do
      _bucket_set "$LOCK_FILE" "$_u" "$_p" restricted
      _op_set "$LOCK_FILE" "$_u" "$_p" RUN_ANY_IN_BACKGROUND ignore
      _op_set "$LOCK_FILE" "$_u" "$_p" RUN_IN_BACKGROUND ignore
      [ "$GMS_ISOLATOR_LEVEL" = "maximum" ] && _op_set "$LOCK_FILE" "$_u" "$_p" WAKE_LOCK ignore
    done
    _count=$((_count + 1))
    sleep 0.1
  done
  [ "$GMS_ISOLATOR_LEVEL" = "maximum" ] && _fw_apply $_targets
  log_gmsiso "[OK] Isolated $_count Google package(s)"
}

release() {
  _fw_clear
  _restore_file "$LOCK_FILE"
}

_wait_locked() {
  local _end=$(( $(date +%s) + $1 ))
  while [ "$(date +%s)" -lt "$_end" ]; do
    _wait_event 15
    _is_locked || return 0
  done
  return 1
}

stop_monitor() {
  _stop_monitor_daemon "$MONITOR_PID_FILE" "$MONITOR_LOCKDIR" "$EVENT_PIPE"
}

start_monitor() {
  stop_monitor
  if ! mkdir "$MONITOR_LOCKDIR" 2>/dev/null; then
    log_gmsiso "[WARN] Monitor lock busy, skipping start"
    return
  fi
  (
    trap '' HUP
    trap 'kill -0 "$feed_pid" 2>/dev/null && kill "$feed_pid" 2>/dev/null; rm -f "$EVENT_PIPE"; rmdir "$MONITOR_LOCKDIR" 2>/dev/null; exit 0' TERM INT

    _MONITOR_PIDFILE="$MONITOR_PID_FILE"
    event_fd=0
    feed_pid=""
    feed_fails=0
    _init_event_pipe
    _start_feed

    local _idle=90
    while true; do
      if ! _is_locked; then
        _wait_event "$_idle"
        if [ "$event_fd" != "1" ]; then
          [ "$_idle" -lt 180 ] && _idle=$((_idle + 30))
        else
          _idle=90
        fi
        continue
      fi
      _idle=90
      if _wait_locked "$LOCK_DELAY"; then
        continue
      fi
      if _call_active; then
        _wait_event 30
        continue
      fi
      log_gmsiso "Locked - isolating Google ($GMS_ISOLATOR_LEVEL)"
      isolate
      while _is_locked; do
        _wait_event 15
        [ "$GMS_ISOLATOR_LEVEL" = "maximum" ] && _fw_ensure
      done
      release
      log_gmsiso "Unlocked - Google restored"
    done
  ) </dev/null >/dev/null 2>&1 &
  echo $! > "$MONITOR_PID_FILE"
  log_gmsiso "[OK] Monitor started (PID $!)"
}

stock() {
  stop_monitor
  release
  _restore_file "$BASE_FILE"
  log_gmsiso "[OK] GMS Isolator reverted"
}

apply() {
  [ "$ENABLE_GMS_ISOLATOR" = "1" ] || return 0
  local _targets
  stop_monitor
  release
  _restore_file "$BASE_FILE"
  _targets=$(_targets)
  if [ -z "$_targets" ]; then
    log_gmsiso "[ERROR] No Google packages found"
    echo "No Google packages found"
    return 1
  fi
  _baseline_apply "$_targets"
  echo "state|applied" >> "$BASE_FILE"
  log_gmsiso "[OK] Applied level=$GMS_ISOLATOR_LEVEL, $(echo "$_targets" | wc -w) package(s)"
  if [ "$GMS_ISOLATOR_LEVEL" != "minimum" ]; then
    start_monitor
  fi
}

list_pkgs() {
  local _inst _p _t _ex _first=1
  _inst=$(pm list packages 2>/dev/null | sed -n 's/^package://p' | tr -d '\r')
  printf '{"status":"ok","packages":['
  while IFS='|' read -r _p _t; do
    case "$_p" in ''|'#'*) continue ;; esac
    printf '%s\n' "$_inst" | grep -qxF "$_p" || continue
    _ex=0
    grep -qxF "$_p" "$EXCLUDE_FILE" 2>/dev/null && _ex=1
    [ "$_first" = "1" ] || printf ','
    _first=0
    printf '{"pkg":"%s","tier":"%s","excluded":%s}' "$_p" "$_t" "$_ex"
  done < "$PKG_LIST"
  printf ']}\n'
}

sync_exclude() {
  local _t _pkg _n=0
  touch "$EXCLUDE_FILE"
  for _t in "$@"; do
    _pkg="${_t#?}"
    grep -q "^$_pkg|" "$PKG_LIST" || continue
    case "$_t" in
      +*) grep -qxF "$_pkg" "$EXCLUDE_FILE" || echo "$_pkg" >> "$EXCLUDE_FILE"; _n=$((_n + 1)) ;;
      -*) grep -vxF "$_pkg" "$EXCLUDE_FILE" > "$EXCLUDE_FILE.tmp"; mv -f "$EXCLUDE_FILE.tmp" "$EXCLUDE_FILE"; _n=$((_n + 1)) ;;
    esac
  done
  [ "$ENABLE_GMS_ISOLATOR" = "1" ] && apply >/dev/null 2>&1
  printf '{"status":"ok","changed":%s}\n' "$_n"
}

case "$1" in
  apply)   apply ;;
  stock)   stock ;;
  list)    list_pkgs ;;
  sync)    shift; sync_exclude "$@" ;;
  *) echo "Usage: $0 {apply|stock|list|sync}"; exit 1 ;;
esac
