"""Slåtten ved midnatt. 40 bars, 150 BPM. Render with NumPy and FFmpeg."""
import numpy as np
import subprocess

rate = 44100
step = rate // 10
length = 40*16*step
mix = np.zeros((length,2))
rng = np.random.default_rng(241224)
def hit(at,wave,level,pan=0):
    start = round(at*step)%length
    sound = wave[:,None]*level*np.sqrt([1-pan,1+pan])
    end = min(length-start,len(wave))
    mix[start:start+end]+=sound[:end]
    mix[:len(wave)-end]+=sound[end:]

t=np.arange(rate)/rate
noise=rng.normal(size=rate)
kick=np.sin(2*np.pi*(48*t+3.8*(1-np.exp(-t*39))))*np.exp(-t*10)
kick+=.12*noise*np.exp(-t*220)
snare=(np.sin(2*np.pi*186*t)*np.exp(-t*28)+noise*np.exp(-t*19))*.58
hat=np.diff(noise)*.19
crash=hat*np.exp(-t[:-1]*4)
def tone(note,duration,part):
    s=t[:round(duration*step)]
    freq=440*2**((note-69)/12)
    p=2*np.pi*freq*s
    if part=='bell':
        wave=(np.sin(p)+.54*np.sin(2.75*p)+.27*np.sin(4.01*p))*np.exp(-s*5)
    elif part=='guitar':
        wave=0
        for ratio in [1,1.4983,2.003]:
            a=p*ratio+.042*np.sin(39*s)
            wave+=np.sin(a)+.46*np.sin(2*a)+.26*np.sin(3*a)+.12*np.sin(5*a)
        wave=np.tanh(2.5*wave*np.exp(-s*4))
        wave=np.convolve(wave,np.hanning(14)/6.5,'same')
        wave-=np.convolve(wave,np.ones(320)/320,'same')
        wave*=np.exp(-s*(10 if duration<=1 else 2))
    elif part=='bass':
        wave=np.sin(p)+.34*np.tanh(3*np.sin(2*p))
    else:
        wave=sum(np.sin(p*h+.26*np.sin(32*s))/h for h in range(1,10))
        wave=(wave+np.sin(p*1.007))*np.exp(-s*3)
    return wave*np.minimum(1,s*450)*np.clip((s[-1]-s)*95,0,1)

riffs=[[0,0,1,0,6,5,1,0],[0,0,0,3,0,1,0,-1],[0,1,0,7,6,0,1,0],[0,0,3,0,1,0,-1,-1]]
for bar in range(40):
    base=bar*16
    root=[38,38,34,33][bar%4]
    half=bar in range(16,20)
    for i in range(16):
        pos=base+i
        if i%(8 if half else 4)==0 or (bar%4==3 and i==14):
            hit(pos,kick,1.24)
        if i in (4,12) or (bar%8==7 and i>=12):
            hit(pos,snare,.72)
        if i%2==0 or bar%4==3:
            hit(pos,hat*np.exp(-t[:-1]*(15 if i%4==2 else 55)),.29 if not half else .12,(-1)**i*.34)
        if i==0 and bar%4==0:hit(pos,crash,.48,-.44)
    for j,interval in enumerate(riffs[bar%4]):
        pos=base+j*2
        if half and j%4:continue
        note=root+interval
        hit(pos,tone(note-12,1.86,'bass'),.44)
        for side in [-1,1]:
            hit(pos+side*.035,tone(note+side*.07,1.8 if j%3==0 else .96,'guitar'),.36,side*.82)
        if bar%8>3 and j in (2,5,7):hit(pos+1,tone(note+12,.88,'guitar'),.23)
    for j,n in enumerate([[65,69,74,73],[70,69,65,63],[62,63,69,70],[69,68,63,61]][bar%4]):
        pos=base+[0,6,9,12][j]
        hit(pos,tone(n+12,8,'bell'),.154,.4)
        hit(pos+3,tone(n+12,7,'bell'),.072,-.55)
        if 8<=bar<16 or 24<=bar<36:
            hit(pos,tone(n,3.4,'lead'),.216,-.12)
    if bar%4==3:
        hit(base+8,crash[:8*step][::-1],.54,.42)
mix=np.tanh(mix*.68)*.81
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f64le','-ar',str(rate),'-ac','2','-i','-',
                '-metadata','title=Slåtten ved midnatt','-b:a','192k','music/slatten.mp3'],input=mix.astype('<f8').tobytes(),check=True)
