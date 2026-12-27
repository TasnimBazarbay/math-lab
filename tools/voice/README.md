# The voice of the lessons

The button **Voice** plays recordings from the folder `voice/`. They are made by [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), voice Heart, on an ordinary computer and for free. The site itself does not need Kokoro.

A recording has the name of its text. When a text changes, the old recording is not played, and the voice of the device reads the new text until a new recording is made:

1. `node tools/voice/texts.mjs > texts.json` collects all texts.
2. `python tools/voice/make.py texts.json voice` records only the new ones. It needs Python with `kokoro`, `soundfile` and `ffmpeg`.
3. `node tools/voice/list.mjs` writes `voice/list.js` and shows recordings that are not used any more.

A word sounds wrong? Add it to `OWN` in `speak.py`, delete its recordings and run the steps again.
