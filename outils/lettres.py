import json,glob
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont(glob.glob('ex_fontsource*/package/files/lilita-one-latin-400-normal.woff')[0])
gs=f.getGlyphSet();cm=f.getBestCmap();u=f['head'].unitsPerEm
out={}
for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZÑu':
    p=DecomposingRecordingPen(gs);gs[cm[ord(c)]].draw(p)
    o=[]
    for op,a in p.value:
        if op=='qCurveTo':
            pts=list(a)
            if pts[-1] is None:
                pts=pts[:-1]; m=((pts[-1][0]+pts[0][0])/2,(pts[-1][1]+pts[0][1])/2); o.append(['M',*m]); pts.append(m)
            for i in range(len(pts)-1):
                q=pts[i];e=pts[i+1] if i==len(pts)-2 else ((q[0]+pts[i+1][0])/2,(q[1]+pts[i+1][1])/2)
                o.append(['Q',*q,*e])
        elif op in('moveTo','lineTo'): o.append([op[0].upper(),*a[0]])
        elif op=='curveTo': o.append(['C',*[v for q in a for v in q]])
        elif op=='closePath': o.append(['Z'])
    out[c]={'w':gs[cm[ord(c)]].width/u,'d':' '.join(x[0]+' '.join(str(round(v/u,3)) for v in x[1:]) for x in o)}
s=json.dumps(out,ensure_ascii=False);print(u,len(s),s[:300]);
open('dist/lettres.js','w').write('// Contours des lettres (police Lilita One, licence OFL), extrudés en 3D par rendu.js\nconst LETTRES='+s.replace('}, ','},\n')+';\n')
