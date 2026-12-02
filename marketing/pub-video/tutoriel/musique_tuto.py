# Musique d'ambiance douce et libre de droits pour le tutoriel (boucle Am-F-C-G).
import numpy as np, wave, sys
sr=44100; D=float(sys.argv[1]); out_path=sys.argv[2]
t=np.arange(int(sr*D))/sr; out=np.zeros_like(t)
f=lambda n:440*2**((n-69)/12)
chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]; bass=[45,41,36,43]
for k in range(int(D/2)+1):
    s=k*2.0; i0=int(s*sr); i1=min(len(t),int((s+2.6)*sr))
    if i0>=len(t): break
    tt=t[i0:i1]-s; env=np.minimum(1,tt/0.3)*np.exp(-tt*0.5)
    for n in chords[k%4]: out[i0:i1]+=0.05*env*(np.sin(2*np.pi*f(n)*tt)+0.25*np.sin(4*np.pi*f(n)*tt))
    out[i0:i1]+=0.09*env*np.sin(2*np.pi*f(bass[k%4])*tt)
for k in range(int(D/0.5)):
    s=k*0.5; c=chords[int(s//2)%4]; n=c[k%3]+12; i0=int(s*sr); i1=min(len(t),int((s+0.5)*sr))
    tt=t[i0:i1]-s; out[i0:i1]+=0.025*np.exp(-tt*7)*np.sin(2*np.pi*f(n)*tt)
for k in range(int(D)):
    s=k*1.0; i0=int(s*sr); i1=min(len(t),int((s+0.2)*sr)); tt=t[i0:i1]-s
    out[i0:i1]+=0.08*np.exp(-tt*20)*np.sin(2*np.pi*(55+60*np.exp(-tt*30))*tt)
out*=np.minimum(1,np.minimum(t/1.5,(D-t)/3)); out/=np.abs(out).max()*1.1
w=wave.open(out_path,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((np.stack([out,out],1)*32767).astype(np.int16).tobytes()); w.close()
