import sys, os, glob, wave, numpy as np, torch
from transformers import SpeechT5Tokenizer, SpeechT5ForTextToSpeech, SpeechT5HifiGan, VitsModel, AutoTokenizer
TEXT, OUT, HUB, XV = sys.argv[1:5]
snap = lambda r: glob.glob(f"{HUB}/models--{r.replace('/', '--')}/snapshots/*")[0]
def save(name, x, sr):
    x = np.asarray(x, np.float32); x = x / max(1e-6, np.abs(x).max()) * 0.9
    with wave.open(f"{OUT}/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype("<i2").tobytes())
torch.manual_seed(0)
# SpeechT5 fine-tuned on Norwegian NST (versae/nb-nst-tts, Apache 2.0) + HiFi-GAN; the speaker is an x-vector.
p = SpeechT5Tokenizer.from_pretrained(snap("versae/nb-nst-tts")); m = SpeechT5ForTextToSpeech.from_pretrained(snap("versae/nb-nst-tts")).eval()
voc = SpeechT5HifiGan.from_pretrained(snap("microsoft/speecht5_hifigan")).eval()
ids = p(TEXT, return_tensors="pt")["input_ids"]
for spk in ("slt", "clb", "bdl", "rms", "ksp", "awb", "jmk"):
    files = sorted(glob.glob(f"{XV}/**/cmu_us_{spk}_arctic*.npy", recursive=True))
    xv = torch.tensor(np.mean([np.load(f) for f in files[:200]], axis=0)).unsqueeze(0)
    xv = torch.nn.functional.normalize(xv, dim=-1)
    with torch.no_grad(): sp = m.generate_speech(ids, xv, vocoder=voc, threshold=0.5, maxlenratio=12.0)
    save(f"speecht5-{spk}", sp.numpy(), 16000); print("speecht5", spk, len(sp) / 16000)
# MMS-TTS (VITS) fine-tuned for Bokmål
for repo in ("thomasht86/mms-tts-nob", "thomasht86/mms-nob-tts"):
    tok = AutoTokenizer.from_pretrained(snap(repo)); vm = VitsModel.from_pretrained(snap(repo)).eval()
    for seed in (0,):
        torch.manual_seed(seed)
        with torch.no_grad(): y = vm(**tok(TEXT.lower(), return_tensors="pt")).waveform[0].numpy()
        save(f"mms-{repo.split('/')[1]}", y, vm.config.sampling_rate); print(repo, len(y) / vm.config.sampling_rate)
