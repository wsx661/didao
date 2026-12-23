# DIDAO 地道 — Speak Chinese Like a Native

> Textbooks teach you **你好吗**. Natives say **最近咋样**.

**DIDAO (地道)** is a lightweight web app that helps global learners discover how Chinese people *actually* talk in everyday life — featuring **100 curated real-world expressions** across 10 topics, **real native-speaker voice recordings**, side-by-side textbook comparisons, translationese pitfalls, and a **60-second Native Challenge**.

## Highlights

- **Real Native Voice Audio**: Original human recordings for everyday spoken expressions and mini dialogues (plus 0.7x slow playback for shadowing).
- **Textbook vs. Native vs. Don't Say**: Side-by-side comparison showing why literal translations sound robotic.
- **Instant Search & Live Ranking**: Search in English, Chinese characters, or toneless pinyin (`lei si le`).
- **60-Second Native Challenge**: Rapid-fire 10-question quiz with streak bonuses, global leaderboard, and downloadable result cards.
- **Apple Liquid Glass UI & Smooth Transitions**: Clean, high-contrast frosted glass aesthetic designed for both desktop and mobile browsers (installable to Home Screen via PWA).

## Project Structure

```text
.
├── index.html             # App shell
├── manifest.webmanifest   # PWA Home Screen manifest
├── css/style.css          # Liquid Glass styles & spring transitions
├── img/                   # Brand mark & app icon
├── js/
│   ├── data-1.js          # Expressions #1–#50
│   ├── data-2.js          # Expressions #51–#100
│   ├── audio-manifest.js  # Index of recorded audio clips
│   └── app.js             # Router, search, audio player, quiz & UI
└── audio/                 # Original native-speaker audio clips
```

## Run Locally

Just open `index.html` in any modern browser, or serve the folder with any static file server.

## Rights Notice

© DIDAO. All rights reserved. Original native-speaker voice recordings, curated copy, and brand assets may not be redistributed or resold without permission.
