import sys, json, wave, numpy as np
from piper import PiperVoice, SynthesisConfig
TEXT = sys.argv[1]; OUT = sys.argv[2]; M = sys.argv[3]
FIX = [("sˈuːfiːʲˌɑ", "sʊfˈiːʲɑ")]  # «Sofia» stressed on -fi-, as the game's no_listx has it for Piper
def render(model, name, sid=None, length=None, noise=None, noise_w=None):
    v = PiperVoice.load(model)
    sents = ["".join(s) for s in v.phonemize(TEXT)]
    audio = []
    for s in sents:
        for a, b in FIX: s = s.replace(a, b)
        ids = v.phonemes_to_ids(list(s))
        cfg = SynthesisConfig(speaker_id=sid, length_scale=length, noise_scale=noise, noise_w_scale=noise_w)
        a = v.phoneme_ids_to_audio(ids, cfg)
        audio.append(np.asarray(a, dtype=np.float32)); audio.append(np.zeros(int(0.18 * v.config.sample_rate), np.float32))
    x = np.concatenate(audio[:-1]); x = x / max(1e-6, np.abs(x).max()) * 0.9
    with wave.open(f"{OUT}/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(v.config.sample_rate); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(name, sents)
cfg = json.load(open(f"{M}/no_NO-nvcc-medium.onnx.json"))
for code, sid in cfg["speaker_id_map"].items():
    for ls in (1.0, 1.15):
        render(f"{M}/no_NO-nvcc-medium.onnx", f"nvcc-{code}-ls{ls}", sid=sid, length=ls)
render(f"{M}/no_NO-talesyntese-medium.onnx", "talesyntese", length=1.0, noise=0.5, noise_w=0.333)
