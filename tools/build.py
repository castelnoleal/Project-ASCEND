import os,sys,glob,re
parts=sys.argv[1]; out=sys.argv[2]
html=open(os.path.join(parts,'00-head.html')).read()
# Older Android WebViews (Chrome 86 and below) do not know `inset`, and before Chrome 108 `dvh` units.
# Spell `inset` out and put a plain fallback in front of every dvh value, so full-screen layers keep their size.
html=re.sub(r'(?<![-\w])inset:\s*([^\s;}]+)\s*(?=[;}])', lambda m: 'top:{0};right:{0};bottom:{0};left:{0}'.format(m.group(1)), html)
html=re.sub(r'((?:min-|max-)?height):\s*([\d.]+)dvh', lambda m: '{0}:{1}vh;{0}:{1}dvh'.format(m.group(1), m.group(2)), html)
js=sorted(glob.glob(os.path.join(parts,'*.js')))
for f in js:
    html+='<script>\n'+open(f).read()+'\n</script>\n'
html+='</body>\n</html>\n'
open(out,'w').write(html)
print('wrote',out,len(html))
