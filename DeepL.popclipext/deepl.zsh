#!/bin/zsh
# DeepL call for the PopClip DeepL extension. In: $TEXT, $TARGET, optional $SOURCE and $DEEPL_KEY.
# Out: body, newline, HTTP code. Without $DEEPL_KEY the key is read from the Alfred Translate
# workflow's data folder. It reaches curl through a temp header file, never a command line. A failed direct call is retried once through the
# local proxy on 127.0.0.1:1082, as the Alfred backend does.
[[ -n $HOME ]] || HOME=$(/usr/bin/dscl . -read "/Users/$(/usr/bin/id -un)" NFSHomeDirectory | /usr/bin/awk '{print $2}')
key_file="$HOME/Library/Application Support/Alfred/Workflow Data/com.ali.translate/deepl.key"
key=$DEEPL_KEY  # from the extension's settings; empty = use the Alfred Translate key file
if [[ -z $key ]]; then
  [[ -r $key_file ]] || { print -rn -- NOKEY; exit 0; }
  key=$(<"$key_file")
fi
key=${key//[[:space:]]/}
[[ -n $key ]] || { print -rn -- NOKEY; exit 0; }
url=https://api-free.deepl.com/v2/translate
[[ $key == *:fx ]] || url=https://api.deepl.com/v2/translate
hdr=$(/usr/bin/mktemp); trap '/bin/rm -f "$hdr"' EXIT
print -rn -- "Authorization: DeepL-Auth-Key $key" > "$hdr"
src=(); [[ -n $SOURCE ]] && src=(-d "source_lang=$SOURCE")
for proxy in "" "http://127.0.0.1:1082"; do
  px=(); [[ -n $proxy ]] && px=(-x $proxy)
  out=$(/usr/bin/curl -s --max-time 8 $px -H @"$hdr" -w $'\n%{http_code}' "$url" -d "target_lang=$TARGET" $src --data-urlencode "text=$TEXT") || continue
  [[ ${out##*$'\n'} == 000 ]] && continue
  print -rn -- "$out"; exit 0
done
print -rn -- NETWORK
