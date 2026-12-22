import sys, json
from faster_whisper import WhisperModel
import subprocess, numpy as np, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
def load(path, sr=16000):
    raw = subprocess.run([FF,'-v','error','-i',path,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
m = WhisperModel("base", device="cpu", compute_type="int8", download_root="/home/user/.cache/whisper")
out = {}
for path, lang in [a.split(':') for a in sys.argv[1:]]:
    segs, _ = m.transcribe(load(path), language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
    words = []
    for s in segs:
        for w in s.words or []:
            words.append((round(w.start,2), round(w.end,2), w.word))
    out[path] = words
    print('==', path)
    print(' '.join(f"{w[2].strip()}[{w[0]}-{w[1]}]" for w in words))
json.dump(out, open('/home/user/.cache/words.json','w'), ensure_ascii=False)
