# Loudness-match the chosen clips (-20 LUFS, peak ≤ -1.5 dBFS), trim silence, pad, and encode as MP3 (64 kbit/s mono).
import sys, json, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
WAV, OUT, PICKS = sys.argv[1:4]
picks = json.load(open(PICKS))
for p in picks:
    x, sr = sf.read(f"{WAV}/{p['src']}.wav", dtype="float32")
    loud = np.nonzero(np.abs(x) > 0.01)[0]; x = x[max(0, loud[0] - int(.02 * sr)): loud[-1] + int(.05 * sr)]
    g = 10 ** ((-20 - pyln.Meter(sr).integrated_loudness(x)) / 20); x = x * g
    pk = np.abs(x).max(); x = x * min(1, 10 ** (-1.5 / 20) / pk)
    x = np.concatenate([np.zeros(int(.08 * sr), np.float32), x, np.zeros(int(.15 * sr), np.float32)])
    sf.write(f"{OUT}/{p['id']}.wav", x, sr, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/{p['id']}.wav", "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", f"{OUT}/{p['id']}.mp3"], check=True)
    print(p["id"], sr, round(len(x) / sr, 2), "s")
