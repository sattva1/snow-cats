#!/bin/bash
# Builds index.html from head.html + game.js + icon
cd "$(dirname "$0")"
python3 - <<'P'
import base64,os
b=lambda p:base64.b64encode(open(p,'rb').read()).decode() if os.path.exists(p) else ''
h=open('head.html').read().replace('%%ICON%%','data:image/png;base64,'+b('assets/icon.png'))
open('index.html','w').write(h+open('game.js').read()+'</script>\n</body>\n</html>\n')
P
