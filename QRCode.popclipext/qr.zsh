#!/bin/zsh
# PopClip QR Code: $QR_TEXT -> PNG, then $1 = preview (opens in Preview), copy (clipboard) or desktop.
# Preview, not Quick Look: a Quick Look panel started from a background app opens behind other windows.
dir=$HOME/Library/Caches/com.ali.popclip.qr
/bin/mkdir -p "$dir" && /usr/bin/find "$dir" -name 'qr-*.png' -mmin +10 -delete 2>/dev/null
png=$dir/qr-$(/bin/date +%s)-$$.png
here=${0:A:h}
case $1 in
  copy) "$here/qr.js" "$png" copy >/dev/null || exit 1; print -rn -- copied ;;
  desktop)
    "$here/qr.js" "$png" >/dev/null || exit 1
    dest="$HOME/Desktop/QR $(/bin/date '+%Y-%m-%d %H.%M.%S').png"
    /bin/cp "$png" "$dest" && /usr/bin/open -R "$dest" && print -rn -- "saved" ;;
  *)
    "$here/qr.js" "$png" >/dev/null || exit 1
    /usr/bin/open -a Preview "$png" && print -rn -- shown ;;
esac
