"""Baklengs jul. A crooked music-box waltz for the other side of the cottage."""
import numpy as np
import subprocess

rate = 44100
rng = np.random.default_rng(1312)
# Same pickup and falling third as Lys i snøen. D harmonic minor with a
# flattened second resolving down over a pedal, then the tune in retrograde.
phrases = [
    ('3--5-8 7--5-- 6-53-2 1-----', [38,37,34,33]),
    ('4--6-9 8-53-- 2--4-3 b---12', [31,38,40,33]),
    ('8-5--3 --5--7 2-35-6 ---b-1', [38,34,31,33]),
    ('3--5-8 7--9-7 8--b-7 1-----', [38,37,34,33]),
    ('------ 3---12 ---b-1 5-----', [26,29,32,33]),
    ('8--9-a b--7-- 6-58-4 3--b--', [34,31,36,33]),
    ('3--5-8 7--5-- 6-53-2 1----b', [38,37,34,33]),
    ('4--6-9 8-53-- 2-b--7 1-----', [31,38,33,26]),
]
notes = dict(zip('123456789ab', [62,64,65,67,69,70,73,74,76,77,63]))
step=.4
length=round(len(phrases)*24*step*rate)
mix=np.zeros((length+rate*8,2))

def strike(start,key,level,pan,voice):
    t=np.arange(rate*5)/rate
    phase=t*2*np.pi*440*2**((key-69)/12)
    if voice=='chime':
        ring=phase+.042*np.sin(12*t)
        wave=(np.sin(ring)+.45*np.sin(ring*1.006)+.34*np.sin(ring*2.71)*np.exp(-t*2)
              +.23*np.sin(ring*4.03)*np.exp(-t*4))
        wave*=np.exp(-t*1.56)*(1-np.exp(-300*t))
    elif voice=='clock':
        wave=(np.sin(phase)+.41*np.sin(phase*2.01)+.17*np.sin(phase*3.03))*np.exp(-t*6.3)*(1-np.exp(-110*t))
    else:
        wind=phase+.43*np.sin(9*t+.2*np.sin(t*11))
        wave=sum(np.sin(wind*p+.07*p)*strength for p,strength in [(1,.77),(1.005,.45),(2,.36),(3,.17),(5,.09)])
        wave*=np.sin(np.pi*np.clip(t/3.5,0,1))**2
    offset=round(start*rate)
    mix[offset:offset+len(t)]+=wave[:,None]*level*np.sqrt([1-pan,1+pan])

for index,(tune,bass) in enumerate(phrases):
    for bar,(line,root) in enumerate(zip(tune.split(),bass)):
        time=(index*4+bar)*6*step
        strike(time,root,.35,-.1,'clock')
        strike(time,root,.27,0,'organ')
        strike(time+.18,57 if bar%2==0 else 56,.064,.46,'organ')
        for pulse in [2,3,5]:
            if bar==3 and pulse>=3: continue
            strike(time+pulse*step,root+([12,19,24][pulse%3]),.105,-.44,'clock')
        for pulse,char in enumerate(line):
            if char=='-':continue
            at=time+pulse*step+.04*(pulse%2)
            key=notes[char]+12
            strike(at,key,.28,.23,'chime')
            if index%2 or pulse==0:
                strike(at+.021,key-12,.16,-.32,'clock')
            if index in (2,5,6):
                strike(at+.605,key-12,.08,-.62,'chime')
# A reversed chime in the gaps, and a long stereo chapel tail.
mix[:len(mix)-length]+=mix[length:]
mix=mix[:length]
for ch in range(2):
    t=np.arange(rate*4)/rate
    ir=rng.normal(size=t.size)*np.exp(-1.65*t)*np.minimum(t*18,1)
    ir/=np.linalg.norm(ir)
    wet=np.fft.irfft(np.fft.rfft(mix[:,ch])*np.fft.rfft(ir,length),length)
    mix[:,ch]+=.55*wet+.115*wet[::-1]
mix*=.71/np.max(np.abs(mix))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                '-metadata','title=Baklengs jul','-b:a','192k','music/baklengs-jul.mp3'],input=mix.astype('<f4').tobytes(),check=True)
