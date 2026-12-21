#!/bin/zsh
# Prints current bonbast.com prices as JSON (Toman) using the bonbast CLI (pipx install bonbast).
# A failed direct fetch is retried once through the local proxy on 127.0.0.1:1082.
bb=
for c in $HOME/.local/bin/bonbast /opt/homebrew/bin/bonbast /usr/local/bin/bonbast; do [[ -x $c ]] && { bb=$c; break; }; done
[[ -n $bb ]] || { print -rn -- NOBONBAST; exit 0; }
for proxy in "" "http://127.0.0.1:1082"; do
  [[ -n $proxy ]] && export HTTPS_PROXY=$proxy HTTP_PROXY=$proxy
  out=$(/usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$bb" export 2>/dev/null) && [[ $out == \{* ]] && { print -rn -- "$out"; exit 0; }
done
print -rn -- NETWORK
