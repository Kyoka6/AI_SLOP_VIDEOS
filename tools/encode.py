"""python tools/encode.py <film>  ->  output/<film>.mp4, then checks the finished file and writes build/<film>/sheet.jpg"""
import json, pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor as Pool
import imageio_ffmpeg
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[1]; slug = sys.argv[1]; B = ROOT/'build'/slug; fr = B/'frames'; FF = imageio_ffmpeg.get_ffmpeg_exe()
J = json.loads((B/'timeline.json').read_text('utf8')); n = round(J['DUR']*30); bad = []
def chk(i):
    try:
        with Image.open(fr/f'{i:05d}.jpg') as im: im.load(); return None if im.size == (1080, 1920) else f'{i}: size {im.size}'
    except Exception as e: return f'{i}: {e}'
with Pool(8) as p: bad = [x for x in p.map(chk, range(n)) if x]
if bad: sys.exit(f'{len(bad)} missing or damaged frames, such as {bad[:3]}. Run the render step again.')
(ROOT/'output').mkdir(exist_ok=True); out = ROOT/'output'/f'{slug}.mp4'; tmp = B/'new.mp4'
subprocess.run([FF, '-v', 'error', '-y', '-framerate', '30', '-i', str(fr/'%05d.jpg'), '-i', str(B/'mix.wav'), '-frames:v', str(n), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '20M', '-bufsize', '30M',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', str(tmp)], check=True)
def ff(*a): r = subprocess.run([FF, '-hide_banner', *a], capture_output=True, text=True, encoding='utf8', errors='replace'); return r.returncode, r.stderr
with Pool(3) as p:
    dec = p.submit(ff, '-v', 'error', '-i', str(tmp), '-f', 'null', '-'); au = p.submit(ff, '-i', str(tmp), '-vn', '-af', 'ebur128=peak=true,silencedetect=n=-45dB:d=0.5', '-f', 'null', '-')
    sh = p.submit(ff, '-v', 'error', '-y', '-i', str(tmp), '-vf', 'fps=2,scale=148:-2,tile=13x' + str(-(-int(J['DUR']*2+1)//13)), '-frames:v', '1', '-q:v', '3', str(B/'sheet.jpg')); vi = p.submit(ff, '-v', 'info', '-i', str(tmp), '-map', '0:v', '-f', 'null', '-')
fails = []; rc, e = dec.result();
if rc or e.strip(): fails.append('decode errors: '+e[:300])
a = au.result()[1]; I = float(re.findall(r'^\s+I:\s+(-?[\d.]+) LUFS', a, re.M)[-1]); pk = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', a)[-1]); gaps = [(float(s), float(d)) for s, d in zip(re.findall(r'silence_start: ([\d.]+)', a), re.findall(r'silence_duration: ([\d.]+)', a))]
frames = int(re.findall(r'frame=\s*(\d+)', vi.result()[1])[-1]); h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', a).groups(); dur = int(h)*3600+int(m)*60+float(s)
if frames != n: fails.append(f'{frames} frames, expected {n}')
if abs(dur-J['DUR']) > .12: fails.append(f'duration {dur}, expected {J["DUR"]}')
if abs(I+14) > 1: fails.append(f'loudness {I} LUFS, expected about -14')
if pk > -.8: fails.append(f'peak {pk} dBFS is too hot')
if any(t < J['DUR']-1.5 for t, _ in gaps): fails.append(f'silent gaps at {gaps}')
last = max(c['e'] for c in J['CAPS'])
if J['DUR']-last < 1: fails.append('the film ends less than a second after the last word')
if fails: sys.exit('VIDEO CHECK FAILED: '+'; '.join(fails)+f'  (file left at {tmp})')
tmp.replace(out); print(f'video: {out.relative_to(ROOT)}  {dur:.1f}s, {frames} frames, 1080x1920, {I} LUFS, peak {pk} dBFS, {out.stat().st_size/1e6:.0f} MB. All checks passed')
