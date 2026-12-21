#!/bin/zsh
# Prints current bonbast.com prices as JSON (Toman) using the bonbast CLI (pipx install bonbast).
# Rates are cached for $TTL_MIN minutes (default 10; 0 = always fetch). A failed direct fetch is
# retried once through the local proxy on 127.0.0.1:1082. If both fail and an older cache exists,
# it is printed after a first line "STALE <epoch of the cache>".
cache=$HOME/Library/Caches/com.ali.popclip.bonbast/rates.json
ttl=$(( ${TTL_MIN:-10} * 60 ))
age() { print $(( $(/bin/date +%s) - $(/usr/bin/stat -f %m "$cache") )); }
if (( ttl > 0 )) && [[ -s $cache ]] && (( $(age) < ttl )); then
  /bin/cat "$cache"; exit 0
fi
bb=
for c in $HOME/.local/bin/bonbast /opt/homebrew/bin/bonbast /usr/local/bin/bonbast; do [[ -x $c ]] && { bb=$c; break; }; done
[[ -n $bb ]] || { print -rn -- NOBONBAST; exit 0; }
for proxy in "" "http://127.0.0.1:1082"; do
  [[ -n $proxy ]] && export HTTPS_PROXY=$proxy HTTP_PROXY=$proxy
  out=$(/usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$bb" export 2>/dev/null) && [[ $out == \{* ]] || continue
  /bin/mkdir -p "${cache:h}" && print -rn -- "$out" > "$cache.tmp" && /bin/mv "$cache.tmp" "$cache"
  print -rn -- "$out"; exit 0
done
if [[ -s $cache ]]; then
  print -r -- "STALE $(/usr/bin/stat -f %m "$cache")"; /bin/cat "$cache"; exit 0
fi
print -rn -- NETWORK
