# Cuts the site's two fonts down to what the pages use: Latin letters, the weights in the styles and tabular figures. Both are under the SIL Open Font License.
# Only needed if the fonts change. Usage: python3 scripts/make-fonts.py (needs fonttools and brotli)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
import os, io
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SETS={'latin':[*range(0x20,0x7f),*range(0xa0,0x100),0x131,0x152,0x153,*range(0x2010,0x2016),0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x2032,0x2033,0x2060,0x20ac,0x2122,0x2212],'latin-ext':[*range(0x100,0x180),*range(0x218,0x21c)]}
for f,w in [('montserrat',(500,900)),('inter',(400,800))]:
    for name,codes in SETS.items():
        t=TTFont(f'node_modules/@fontsource-variable/{f}/files/{f}-{name}-wght-normal.woff2'); t=instantiateVariableFont(t,{'wght':w}); b=io.BytesIO(); t.flavor=None; t.save(b); b.seek(0); t=TTFont(b)
        o=subset.Options(); o.layout_features=['kern','mark','mkmk','ccmp','locl','calt','liga','tnum','rvrn','rclt']; o.flavor='woff2'; o.hinting=False
        s=subset.Subsetter(o); s.populate(unicodes=codes); s.subset(t); p=f'src/fonts/{f}-{name}.woff2'; t.flavor='woff2'; t.save(p); print(p,os.path.getsize(p))
