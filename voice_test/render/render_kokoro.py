# Canora Norwegian (Kokoro-82M fine-tune) with the game's own text-to-phoneme pipeline (SofiaSpace tts/render-voice.py),
# using its two voices and, as experiments, Kokoro-82M v1.0's stock voice packs and blends with ingrid.
import sys, os, wave, importlib.util, numpy as np, onnxruntime as ort, json
TTS = os.environ.get("SOFIASPACE_TTS", "../SofiaSpace/tts")  # tts/ in the SofiaSpace repository (render-voice.py, g2p_no.py, espeak-nb)
spec = importlib.util.spec_from_file_location("rv", f"{TTS}/render-voice.py"); rv = importlib.util.module_from_spec(spec); spec.loader.exec_module(rv)
TEXT, OUT, MODEL, CANORA_VOICES, KOKORO_VOICES = sys.argv[1:6]
ps = rv.phonemize([TEXT])[0]; print("phonemes:", ps)
vocab = json.load(open(f"{TTS}/src/canora-config.json", encoding="utf-8"))["vocab"]
ids = [0] + [vocab[p] for p in ps if p in vocab][:510] + [0]
sess = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"])
load = lambda p: np.fromfile(p, dtype=np.float32).reshape(-1, 1, 256)
V = {"ingrid": load(f"{CANORA_VOICES}/ingrid.bin"), "lars": load(f"{CANORA_VOICES}/lars.bin")}
for f in sorted(os.listdir(KOKORO_VOICES)):
    if f[:2] in ("af", "bf", "ef", "ff", "if", "pf", "hf", "jf", "zf") and f != "af.bin": V[f[:-4]] = load(f"{KOKORO_VOICES}/{f}")
jobs = [(n, v) for n, v in V.items()]
for n in list(V):
    if n not in ("ingrid", "lars"): jobs.append((f"ingrid+{n}", 0.5 * V["ingrid"] + 0.5 * V[n]))
for n, voice in jobs:
    for speed in ([0.9] if n not in ("ingrid",) else [0.9]):
        a = sess.run(None, {"input_ids": np.array([ids], np.int64), "style": voice[min(len(ps), len(voice)) - 1], "speed": np.array([speed], np.float32)})[0].reshape(-1)
        a = rv.trim(a); a = a / max(1e-6, np.abs(a).max()) * 0.9
        with wave.open(f"{OUT}/kokoro-{n}.wav", "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((a * 32767).astype("<i2").tobytes())
print(len(jobs), "rendered")
