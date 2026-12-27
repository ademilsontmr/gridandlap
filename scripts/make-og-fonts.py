# Cuts the four weights used in the share images out of the site's own fonts (both under the SIL Open Font License).
# Only needed if the fonts change. Usage: python3 scripts/make-og-fonts.py (needs fonttools and brotli)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as I
import os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R='node_modules/@fontsource-variable/'
for n,f,st,w in [('head','montserrat','normal',800),('num','montserrat','italic',900),('text','inter','normal',500),('bold','inter','normal',700)]:
    for sub in ['latin','latin-ext']:
        t=TTFont(f'{R}{f}/files/{f}-{sub}-wght-{st}.woff2');t=I(t,{'wght':w});t.flavor=None;t.save(f'src/og/fonts/{n}-{sub}.ttf')
