# Regenerates src/ui/fonts.css from the installed @fontsource packages (only needed if fonts change).
import base64
def face(fam, pkg, w):
    d = base64.b64encode(open(f'node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2', 'rb').read()).decode()
    return f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{d}) format("woff2")}}\n'
open('src/ui/fonts.css', 'w').write(face("Baloo 2", "baloo-2", 600) + face("Baloo 2", "baloo-2", 800) + face("Nunito", "nunito", 500) + face("Nunito", "nunito", 700) + face("Nunito", "nunito", 800))
