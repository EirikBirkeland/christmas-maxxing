"""Lys i snøen. Render from the cottage directory with Python, NumPy and FFmpeg."""
import numpy as np
import subprocess
import sys

arrangement = sys.argv[1] if len(sys.argv) > 1 else "evening"
filename = {"afternoon": "vinterdag", "evening": "lys-i-snoen", "night": "stille-sno"}[arrangement]
title = {"afternoon": "Vinterdag", "evening": "Lys i snøen", "night": "Stille snø"}[arrangement]

rate = 44100
rng = np.random.default_rng(2412)
# D major. 6/8, with a little space at the ends of phrases.
scale = (62, 64, 66, 67, 69, 71, 73)
def pitch(degree):
    octave, note = divmod(degree - 1, 7)
    return scale[note] + 12 * octave

# Root, open fifth or third, then inner voices from bottom to top.
chords = {
    'D': (38,45,54,57), 'D9': (38,45,52,54), 'G': (43,50,55,59),
    'A': (45,52,55,61), 'As': (45,52,57,62), 'Em': (40,47,55,59),
    'Bm': (35,42,50,54), 'F': (42,49,54,57), 'D/F': (42,50,54,57),
    'G6': (43,50,52,59), 'A/C': (37,45,52,57), 'G/B': (35,43,50,55),
    'D/A': (45,50,54,57), 'Gm': (43,50,55,58)
}
# Each digit is an attack, dashes let the sound ring.
intro = 'D9 ------ G ------ D/F ---2-3 As 5-----'
verse = '''
D 3--5-8 A/C 7--5-- Bm 6-53-2 D/F 3-----
G 4--6-9 D/F 8-53-- Em 2--4-3 A 2---12
D 3--5-8 F 7--9-7 Bm 8-65-3 D/A 5-----
G 6-54-3 D/F 5--3-1 Em 2-34-2 As 5-----
'''
bridge = '''
G 8--9-a D/F 5---35 G/B 6--8-6 D/A 5--3--
Em 4-36-4 Bm 3-21-- G6 2--4-6 A 7---52
'''
returning = '''
D 3--5-8 A/C 7--5-9 Bm 8-65-3 D/F 5---35
G 6--8-a D/F 9-85-- Em 4-32-3 A 2-----
G 8--6-4 D/F 5--3-1 Gm 4--3-2 D 1-----
'''
coda = 'G ---3-4 D/A 5----- As 2----- D9 1-----'
score = (intro+ ' '+verse+bridge+returning+' '+coda).split()
bars = list(zip(score[::2], score[1::2]))
lengths = [2.24 + .045*np.cos(i*1.7) + (.22 if i%4==3 else 0) for i in range(len(bars))]
lengths[-1] += 1.4
times = np.cumsum([0]+lengths)
frames = round(times[-1]*rate)
mix = np.zeros((frames + 9*rate, 2), dtype=np.float32)

def play(start, midi, velocity, pan, kind='felt', hold=1.8):
    t = np.arange(round((hold+2.7)*rate))/rate
    freq = 440 * 2**((midi-69)/12)
    phase = 2*np.pi*freq*t
    release = np.exp(-np.maximum(t-hold, 0)*4.5)
    if kind == 'harp':
        # A pair of slightly detuned strings with a gently changing attack.
        wave = np.zeros_like(t)
        for n, a in enumerate([1, .43, .18, .15, .06, .033], 1):
            pair = np.sin(phase*n)+.76*np.sin(phase*n*1.0027)
            wave += a*pair*np.exp(-t*(1.35+.41*n))
        wave *= .53*(1-np.exp(-t*370))*release
    elif kind == 'flute':
        breath = phase + .064*np.sin(2*np.pi*4.4*t)
        wave = np.sin(breath) + .147*np.sin(2*breath) + .04*np.sin(3*breath)
        wave *= (1-np.exp(-t*26))*np.exp(-t*.56)*np.exp(-np.maximum(t-hold,0)*8)
    elif kind == 'felt':
        wave = np.zeros_like(t)
        for partial, amplitude in enumerate([1,.39,.17,.085,.03,.023,.014],1):
            stretch = 1+.000085*partial**2
            note = phase*partial*stretch
            wave += amplitude*(.66*np.sin(note)+.34*np.sin(note*1.0014))*np.exp(-t*(.52+.37*partial+freq*.0009))
        wave *= (1-np.exp(-t*120))*release
    elif kind == 'bell':
        wave = (np.sin(phase)+.22*np.sin(2.006*phase)*np.exp(-t*2)+.1*np.sin(3.97*phase)*np.exp(-t*5))
        wave *= (1-np.exp(-t*210))*np.exp(-t*1.27)*release
    else:
        note = phase+.064*np.sin(2*np.pi*4.95*t)
        wave = np.sin(note)+.35*np.sin(2*note)+.12*np.sin(3*note)
        wave *= np.sin(np.clip(t/.88,0,1)*np.pi/2)**2*np.exp(-np.maximum(t-hold,0)*2.35)
    first = round(start*rate)
    mix[first:first+len(t)] += (velocity*wave[:,None])*np.sqrt([.5-pan*.5,.5+pan*.5])

for i,(name, line) in enumerate(bars):
    start = times[i]+.11
    beat = lengths[i]/6
    root, low, middle, high = chords[name]
    if arrangement == 'afternoon':
        play(start, root, .39, -.19, 'harp', beat*5)
        for pulse, key in enumerate([low, middle, high, middle, high, middle]):
            if pulse == 5 and i%4 == 3: continue
            play(start+beat*pulse, key, .21 if pulse%3 == 0 else .138, -.29+.06*pulse, 'harp')
        for pulse, char in enumerate(line):
            if char == '-': continue
            at, note = start+beat*pulse+.021, pitch(int(char,16))
            play(at, note, .52 if pulse == 0 else .39, .16, 'felt')
            if 9 <= i < 24 or 32 <= i < 40:
                play(at+.022, note+12, .151, .32, 'flute', beat*1.37)
            elif pulse == 0:
                play(at+.008, note+12, .118, .36, 'bell', 1.9)
        continue
    if arrangement == 'night':
        play(start,root,.29,-.12,'bow',beat*5.7)
        play(start+.11,low,.24,-.35,'felt',beat*4)
        play(start+beat*3,middle,.163,.32,'harp',beat*2)
        if i%4 == 0: play(start+.26,high+12,.082,.43,'bell',3.5)
        for pulse, char in enumerate(line):
            if char == '-': continue
            at, note = start+beat*pulse+.017, pitch(int(char,16))
            play(at, note, .421 if pulse == 0 else .325, .04, 'harp')
            if pulse == 0 and i > 3:
                play(at+.025,note,.093,-.36,'flute',beat*2.65)
        continue
    play(start, root, .43, -.22, hold=beat*5)
    broken = [low,middle,high,middle,low] if i%2==0 else [low,high,middle,high,middle]
    for pulse, key in enumerate(broken,1):
        if pulse==5 and i%4==3 or pulse>2 and i==len(bars)-1: continue
        play(start+beat*pulse+rng.uniform(-.012,.017),key,.26 if pulse==3 else .18,-.29+.1*pulse)
    if 11<i<41:
        for voice, pan in [(middle,-.45),(high,.45)]:
            play(start,voice,.084,pan,'bow',beat*5.1)
    for pulse,char in enumerate(line):
        if char=='-': continue
        midi = pitch(int(char,16))
        at = start+pulse*beat+rng.uniform(.006,.025)
        play(at,midi,(.71 if pulse==0 else .55)*rng.uniform(.9,1.09),.16)
        if pulse==0 and (i%4==0 or 27<i<36) or i in (2,3,40,41):
            play(at+.035,midi+12,.115,.38,'bell',3)
# Circular stereo room response, so the tail of the final chord crosses the loop seam.
mix[:len(mix)-frames] += mix[frames:]
mix = mix[:frames]
for channel in range(2):
    t = np.arange(rate*3)/rate
    impulse = rng.standard_normal(len(t))*np.exp(-t*2.65)*np.minimum(t*20,1)
    impulse[:round(rate*.024)] = 0
    impulse /= np.linalg.norm(impulse)
    wet = np.fft.irfft(np.fft.rfft(mix[:,channel])*np.fft.rfft(impulse, frames), frames)
    mix[:,channel] += .32*wet
mix *= .78/np.max(np.abs(mix))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                '-metadata','title='+title,'-b:a','192k','music/'+filename+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
