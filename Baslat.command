#!/bin/zsh
cd "${0:A:h}"
if command -v node >/dev/null; then
  node server.js
elif [[ -x /Applications/ChatGPT.app/Contents/Resources/node ]]; then
  /Applications/ChatGPT.app/Contents/Resources/node server.js
else
  echo "Node.js 20+ gerekiyor. Tek oyuncu için KnightArena.html dosyasını açın."
fi
