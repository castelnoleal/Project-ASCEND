import os,sys,glob,re
parts=sys.argv[1]; out=sys.argv[2]
html=open(os.path.join(parts,'00-head.html')).read()
# Older Android WebViews (Chrome 86 and below) do not know `inset`, and before Chrome 108 `dvh` units.
# Spell `inset` out and put a plain fallback in front of every dvh value, so full-screen layers keep their size.
html=re.sub(r'(?<![-\w])inset:\s*([^\s;}]+)\s*(?=[;}])', lambda m: 'top:{0};right:{0};bottom:{0};left:{0}'.format(m.group(1)), html)
html=re.sub(r'((?:min-|max-)?height):\s*([\d.]+)dvh', lambda m: '{0}:{1}vh;{0}:{1}dvh'.format(m.group(1), m.group(2)), html)
# color-mix() needs Chrome 111. In older WebViews a declaration that mixes var() and color-mix() becomes empty
# instead of falling back, which left primary buttons dark on dark. Add a fallback rule for each one, with the
# mix replaced by its main colour, used only where color-mix is not supported.
MIX=re.compile(r'color-mix\(in srgb,\s*((?:[^,()]|\([^()]*\))+?)\s*(\d+(?:\.\d+)?%)?\s*,\s*((?:[^,()]|\([^()]*\))+?)\s*(\d+(?:\.\d+)?%)?\s*\)')
def unmix(v):
    while 'color-mix(' in v:
        n=MIX.sub(lambda m: (m.group(1) if (float(m.group(2)[:-1]) if m.group(2) else (100-float(m.group(4)[:-1]) if m.group(4) else 100))>=50 else m.group(3)), v)
        if n==v: break
        v=n
    return v
end=html.index('</style>'); css=html[:end]; fb=[]
for m in re.finditer(r'([^{}]+)\{([^{}]*color-mix[^{}]*)\}', css):
    sel=m.group(1).strip()
    if sel.startswith('@') or sel.startswith('from') or sel.startswith('to') or re.match(r'^[\d.%, ]+$', sel): continue
    decls=[d for d in m.group(2).split(';') if 'color-mix' in d]
    fb.append(sel+'{'+';'.join(unmix(d) for d in decls)+'}')
if fb: html=html[:end]+'\n@supports not (color:color-mix(in srgb,red,blue)){'+''.join(fb)+'}\n'+html[end:]
js=sorted(glob.glob(os.path.join(parts,'*.js')))
for f in js:
    html+='<script>\n'+open(f).read()+'\n</script>\n'
html+='</body>\n</html>\n'
open(out,'w').write(html)
print('wrote',out,len(html))
