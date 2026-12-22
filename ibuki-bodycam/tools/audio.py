"""Cut TTS takes into lines, trim + loudness-match every voice line, export mp3 + manifest."""
import json, os, subprocess
import numpy as np
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "audio", "raw")
OUT = os.path.join(ROOT, "audio", "lines")
SR = 44100

def load(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def save(x, path):
    subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-i", "-",
                    "-c:a", "libmp3lame", "-b:a", "64k", path], input=x.astype(np.float32).tobytes(), check=True)

def frame_db(x, hop=441):
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(rms)

def quiet_cut(x, t0, t1):
    """Middle of the longest quiet run inside [t0, t1] (seconds)."""
    db = frame_db(x)
    a, b = max(0, int(t0 * 100)), min(len(db), int(t1 * 100) + 1)
    thr = max(np.percentile(db, 5) + 8, -48)
    best, cur, best_rng = 0, None, None
    for i in range(a, b):
        if db[i] < thr:
            cur = i if cur is None else cur
            if i - cur + 1 > best:
                best, best_rng = i - cur + 1, (cur, i)
        else:
            cur = None
    if best_rng is None:
        return int((t0 + t1) / 2 * SR)
    return int((best_rng[0] + best_rng[1] + 1) / 2 * 0.01 * SR)

def trim(x, pad=0.04):
    db = frame_db(x)
    loud = np.where(db > -45)[0]
    if len(loud) == 0:
        return x
    s = max(0, int((loud[0] * 0.01 - pad) * SR))
    e = min(len(x), int(((loud[-1] + 1) * 0.01 + pad * 3) * SR))
    y = x[s:e].copy()
    f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y

def normalize(x, target_db=-18.0):
    db = frame_db(x)
    voiced = db[db > -40]
    if len(voiced) == 0:
        return x
    level = 10 * np.log10(np.mean(10 ** (voiced / 10)))
    g = 10 ** ((target_db - level) / 20)
    y = x * g
    peak = np.max(np.abs(y))
    if peak > 0.89:  # soft limit the few peaks above the ceiling
        k = 0.75
        over = np.abs(y) > k
        y[over] = np.sign(y[over]) * (k + (0.89 - k) * np.tanh((np.abs(y[over]) - k) / (0.89 - k)))
    return y

manifest = {}

def emit(name, x, level=-18.0):
    y = normalize(trim(x), level)
    save(y, os.path.join(OUT, name + ".mp3"))
    manifest[name] = round(len(y) / SR, 2)

def split(src, spec):
    """spec: list of (name, start_of_first_word, end_of_last_word) taken from word timestamps."""
    x = load(os.path.join(RAW, src))
    cuts = [0]
    for (_, _, end), (_, start, _) in zip(spec, spec[1:]):
        cuts.append(quiet_cut(x, end - 0.15, start + 0.15))
    cuts.append(len(x))
    for i, (name, _, _) in enumerate(spec):
        emit(name, x[cuts[i]:cuts[i + 1]])

os.makedirs(OUT, exist_ok=True)

split("officer_a.mp3", [
    ("o_scene", 0.0, 2.2), ("o_knock", 2.78, 4.22), ("o_sensei", 4.98, 8.88), ("o_grownup", 9.38, 10.84),
    ("o_glass", 11.3, 13.86), ("o_inside", 14.46, 17.68), ("o_drawing", 18.18, 20.5), ("o_santa", 21.02, 22.52),
    ("o_nothanks", 23.08, 24.86), ("o_onebite", 25.42, 27.22)])
split("officer_b.mp3", [
    ("o_hear", 0.0, 2.16), ("o_backup", 2.92, 10.12), ("o_locked", 10.6, 11.04), ("o_hell", 11.6, 12.06),
    ("o_coming", 12.48, 15.32), ("o_stay", 15.66, 18.6), ("o_badge", 18.96, 20.62), ("o_onemore", 21.08, 22.68),
    ("o_haveto", 23.18, 25.64), ("o_seniors", 26.1, 30.98)])
split("victim.mp3", [("v_help", 0.0, 2.18), ("v_counting", 2.62, 5.26), ("v_pudding", 5.8, 11.56), ("v_hide", 12.14, 13.44)])
split("dispatch.mp3", [("d_call", 0.0, 11.76), ("d_loop", 12.46, 21.78), ("d_year", 22.32, 28.2),
                       ("d_patch", 28.6, 31.68), ("d_home", 32.28, 36.72)])

ib = lambda n: load(os.path.join(RAW, "ibuki", n + ".mp3"))
for n in ["gachaget", "cafe_monolog_1", "cafe_monolog_2", "cafe_monolog_3", "cafe_monolog_4", "cafe_monolog_5",
          "exweapon_get", "growup_1", "growup_4", "relationship_up_2", "battle_covered_1", "battle_tacticalaction_1",
          "battle_buffed_1", "battle_retire", "exskill_1", "exskill_3", "exskill_level_1", "login_1", "login_2",
          "lobby_1_2", "season_xmas", "eventshop_login_1", "eventshop_login_2", "eventshop_buy_1",
          "eventshop_buy_3", "tactic_victory_1", "tactic_victory_2", "tactic_defeat_1", "tactic_defeat_2",
          "formation_select", "commonskill", "exskill_2", "eventshop_buy_2", "lobby_3", "battle_in_1",
          "battle_in_2", "tactic_in_1"]:
    emit("i_" + n, ib(n))
h = ib("season_halloween")
cut = quiet_cut(h, 5.3, 6.4)
emit("i_halloween_gao", h[:cut])
emit("i_halloween_are", h[cut:])
ny = ib("season_newyear_1")
emit("i_newyear", ny[: quiet_cut(ny, 1.7, 3.0)])
t = ib("title")
emit("i_giggle", t[quiet_cut(t, 1.25, 1.6):], -20)
emit("i_title", t)

json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print(len(manifest), "lines")
for k, v in manifest.items():
    print(f"{k}:{v}", end="  ")
