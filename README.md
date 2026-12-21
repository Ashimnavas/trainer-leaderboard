# Trainer Leaderboard — By ANware

An interactive, zero-backend classroom & HDMI TV leaderboard by **ANware** featuring an obsidian-black & brushed metallic-silver theme, live scoring, fixed command navigation bar, custom countdown timer, non-repeating spinning picker wheel, team auto-totals, and automatic local + system backup storage.

## Features

- **Obsidian & Metallic Silver Theme**: Designed around the **TL** monogram logo with dark mode by default and a matching platinum light mode toggle.
- **Batch Code & Batch Name Folders**: Organize multiple classes by **Batch Code**, **Batch Name**, and **Start Time**.
- **Fixed Top Command Bar**: Cleanly switch between **Students**, **Teams**, **Split View**, **Timer**, and **Picker** from a single pinned top navigation strip that stays fixed while scrolling.
- **Custom Live Timer**: Set any custom minutes and seconds (or use quick presets `30s`, `1m`, `3m`, `5m`, `10m`, `15m`, `30m`) with live progress tracking and audio chime.
- **No-Repeat Picker Wheel**: Interactive spinning wheel that picks one student at a time without repeating until you click **Reset Wheel**.
- **Live Scoring & Effects**: Fast `+1`, `+2`, `+5`, `-1` scoring with reason tags, animated rank-change arrows (`▲` / `▼`), attendance day tracking, confetti celebrations, and toggleable Web Audio SFX.
- **Automatic Local Storage + System Backup**:
  - Works out of the box for anyone cloning from GitHub—all changes auto-save automatically in `localStorage` & IndexedDB so your data loads automatically the next time you open the app.
  - When running locally with `npm run dev` or `npm run preview` (`Start-Leaderboard.bat`), progress also auto-saves to disk.
  - Use **PIN & Backup** (or the **Auto-Saved** memory card menu) anytime to save a portable `.json` backup to your computer and load it on any browser or machine.

## Quick Start

```bash
git clone https://github.com/Ashimnavas/trainer-leaderboard.git
cd trainer-leaderboard
npm install
npm run dev
```

Or build and run the production preview:

```bash
npm run build
npm run preview -- --port 4173 --host
```

Windows users can also double-click `Start-Leaderboard.bat`.

Default Instructor PIN: **`1337`** (you can change it anytime under **PIN & Backup**).

## Brand

**Trainer Leaderboard** • By **ANware**
