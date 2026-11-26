# Puts the MP3 clips and their check results into voice_test/index.html (between <script id="clip-data"> and </script>),
# so the page stays one self-contained file.
#
#   python3 embed.py <folder with <id>.mp3 from prep.py> <qa.json from qa.py run on that folder>
import base64
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
clips_dir, qa_file = sys.argv[1:3]
page = os.path.join(HERE, "..", "index.html")
picks = json.load(open(os.path.join(HERE, "picks.json"), encoding="utf-8"))
qa = json.load(open(qa_file, encoding="utf-8"))
data = {"clips": {}, "qa": {}}
for p in picks:
    with open(os.path.join(clips_dir, p["id"] + ".mp3"), "rb") as f:
        data["clips"][p["id"]] = base64.b64encode(f.read()).decode()
    q = qa[p["id"]]
    data["qa"][p["id"]] = {"f0": q["f0"], "dur": q["dur"], "heard": q["heard"], "wer": q["wer"]}
html = open(page, encoding="utf-8").read()
blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
html, n = re.subn(r'(<script id="clip-data" type="application/json">).*?(</script>)',
                  lambda m: m.group(1) + blob + m.group(2), html, flags=re.S)
assert n == 1, "clip-data block not found"
open(page, "w", encoding="utf-8").write(html)
print(f"Embedded {len(picks)} clips; the page is {len(html) / 1024:.0f} KB")
