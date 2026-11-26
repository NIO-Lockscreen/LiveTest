# Rendering the voice test clips

`voice_test/index.html` is self-contained: the 16 clips are embedded in it as MP3. Use these scripts only to change the sentence or the voices.

Requirements: Python 3 with `piper-tts onnxruntime numpy soundfile scipy torch transformers sentencepiece librosa jiwer pyloudnorm huggingface_hub`, plus `ffmpeg`, `espeak-ng` and `node`. You also need a checkout of SofiaSpace, because the Kokoro voices use the game's own phonemizer from its `tts/` folder.

1. Download the models:
   - Piper: `no_NO-nvcc-medium` and `no_NO-talesyntese-medium` from `rhasspy/piper-voices`.
   - Canora: `onnx/model.onnx` and `voices/*.bin` from `empiriolabsai/canora-norwegian` at revision 1beb26b.
   - Kokoro voice packs: `voices/*.bin` from `onnx-community/Kokoro-82M-v1.0-ONNX`.
   - Hugging Face: `versae/nb-nst-tts`, `microsoft/speecht5_hifigan`, `thomasht86/mms-tts-nob`, `NbAiLab/nb-whisper-small` and the `Matthijs/cmu-arctic-xvectors` dataset, with the zip unpacked.
2. Render the candidates. `T` is the sentence.
   - `python3 render_piper.py "$T" wav <piper dir>`
   - `SOFIASPACE_TTS=<SofiaSpace>/tts python3 render_kokoro.py "$T" wav <model.onnx> <canora voices dir> <kokoro voices dir>`
   - `python3 render_hf.py "$T" wav <HF hub cache> <x-vector dir>`
   - `sh render_espeak.sh wav`
3. `python3 qa.py <HF hub cache> wav qa.json` transcribes each clip with NB-Whisper small and measures its pitch. Update the sentence in `qa.py` as well.
4. Choose the voices in `picks.json`. Then run `python3 prep.py wav final picks.json`, which matches loudness at −20 LUFS and encodes MP3 at 64 kbit/s.
5. Run `python3 qa.py <HF hub cache> final qa_final.json`, then `python3 embed.py final qa_final.json`. If the sentence changed, update `REF_TEXT` and the `<q>` in `index.html`.
