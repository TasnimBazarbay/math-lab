# Makes the recordings of the site: python make.py texts.json OUT [part of parts]. Ready files are skipped.
import json, pathlib, subprocess, sys, time
import numpy as np
import speak

texts, out = json.load(open(sys.argv[1], encoding='utf8')), pathlib.Path(sys.argv[2])
part, parts = (int(x) for x in sys.argv[3:5]) if len(sys.argv) > 4 else (0, 1)
limit = float(sys.argv[5]) if len(sys.argv) > 5 else 1e9
RATE, LEVEL = 24000, 0.12

def clean(a):
    """No long silence at the ends, the same loudness for all recordings."""
    loud = np.flatnonzero(np.abs(a) > 0.01)
    a = a[max(0, loud[0] - 1200):loud[-1] + 3600]
    active = a[np.abs(a) > 0.02]
    gain = LEVEL / np.sqrt(np.mean(active ** 2))
    return a * min(gain, 0.9 / np.max(np.abs(a)))

speak.load()
read, pack, start, made, seconds = speak.Reader(), speak.voice('af_heart'), time.time(), 0, 0
for t in texts[part::parts]:
    file = out / f"{t['name']}.mp3"
    if file.exists(): continue
    if time.time() - start > limit: break
    a = clean(speak.sound(read(t['read']), pack))
    tmp = file.with_suffix('.part')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '48k', '-f', 'mp3', str(tmp)], input=a.astype('<f4').tobytes(), check=True)
    tmp.replace(file)
    made += 1; seconds += len(a) / RATE
print('part', part, 'made', made, 'files,', round(seconds), 's of sound in', round(time.time() - start), 's; not in the dictionary:', speak.unknown)
