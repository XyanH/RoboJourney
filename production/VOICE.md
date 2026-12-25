# Kiro's narration voice

**Chosen voice:** "Paula" (fish.audio id `c2623f0c075b4492ac367989aee1576f`), model `s3-pro-free`.

**Why:** Paula is tagged *educational* and *conversational*, which fits a friendly robot explaining maths to teenagers. Of the three shortlisted voices, her sample was the shortest for the same sentence (10.9 s, against 11.0 s for Ethan and 11.9 s for Sarah), so she sounds brisk without being rushed.

**How it was compared:** the same 159-character line rendered with Sarah, Ethan and Paula (`npm run voice-samples`). Samples are in `production/out/voice-samples/`.

**Limit of this check:** the choice was made from the voice tags and clip lengths. Nobody listened to the samples. Listen to `production/out/voice-samples/*.mp3` before the final render and swap the id in `production/tts/fish.js` if you prefer another voice. The narration cache is keyed by voice id, so a swap regenerates the audio (about 150 API calls).
