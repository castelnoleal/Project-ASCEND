import os,sys,glob
parts=sys.argv[1]; out=sys.argv[2]
html=open(os.path.join(parts,'00-head.html')).read()
js=sorted(glob.glob(os.path.join(parts,'*.js')))
for f in js:
    html+='<script>\n'+open(f).read()+'\n</script>\n'
html+='</body>\n</html>\n'
open(out,'w').write(html)
print('wrote',out,len(html))
