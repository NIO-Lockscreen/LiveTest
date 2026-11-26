import sys, glob, os, json, re, numpy as np, librosa, torch, jiwer
from transformers import pipeline
HUB, WAV, OUT = sys.argv[1:4]
REF = "hei sofia skal vi fly til månen i dag"
snap = glob.glob(f"{HUB}/models--NbAiLab--nb-whisper-small/snapshots/*")[0]
asr = pipeline("automatic-speech-recognition", model=snap, device="cpu")
norm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^\wæøå ]", " ", s.lower())).strip()
res = {}
for f in sorted(glob.glob(f"{WAV}/*.wav") + glob.glob(f"{WAV}/*.mp3")):
    y, sr = librosa.load(f, sr=16000)
    f0, vf, _ = librosa.pyin(y, fmin=60, fmax=500, sr=sr, frame_length=1024)
    f0 = f0[vf & ~np.isnan(f0)]
    txt = asr(y.copy(), generate_kwargs={"language": "no", "task": "transcribe", "num_beams": 5})["text"]
    n = norm(txt); w = jiwer.wer(REF, n) if n else 1.0
    res[os.path.splitext(os.path.basename(f))[0]] = dict(dur=round(len(y) / sr, 2), f0=round(float(np.median(f0)), 1) if len(f0) else None, heard=txt.strip(), wer=round(w, 3))
    print(f"{os.path.basename(f):34s} {res[os.path.splitext(os.path.basename(f))[0]]}", flush=True)
json.dump(res, open(OUT, "w"), ensure_ascii=False, indent=1)
