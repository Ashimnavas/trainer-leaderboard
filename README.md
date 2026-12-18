# ABware — Interactive Classroom Leaderboard

[Ashim M N](https://www.linkedin.com/in/ashim-m-n)

An interactive, zero-backend classroom & HDMI TV leaderboard with live scoring, custom countdown timer, non-repeating spinning picker wheel, team auto-totals, and automatic local + system backup storage.

## Features

- **Batch Code & Batch Name Folders**: Organize multiple classes by **Batch Code**, **Batch Name**, and **Start Time**.
- **Interactive Header Modes**: Cleanly switch between **Students**, **Teams**, **Split View**, **Timer**, and **Picker** right from the batch header.
- **Custom Live Timer**: Set any custom minutes and seconds (or use quick presets `1m`, `3m`, `5m`, `10m`, `15m`) with live progress tracking and audio chime.
- **No-Repeat Picker Wheel**: Interactive spinning wheel that picks one student at a time without repeating until you click **Reset Wheel**.
- **Live Scoring & Effects**: Fast `+1`, `+2`, `+5`, `-1` scoring with reason tags, animated rank-change arrows (`▲` / `▼`), attendance day tracking, confetti celebrations, and toggleable Web Audio SFX.
- **Automatic Local Storage + System Backup**:
  - Works out of the box for anyone cloning from GitHub—all changes auto-save automatically in `localStorage` & IndexedDB so your data loads automatically the next time you open the app.
  - When running locally with `npm run dev` or `npm run preview` (`Start-Leaderboard.bat`), progress also auto-saves to `data/abware-progress.json`.
  - Use **Backup & PIN** (or the **Download Backup** / **Restore Backup** options) anytime to save a portable `.json` backup to your computer and load it on any browser or machine.

## Quick Start (for GitHub Users)

```bash
git clone <your-repo-url>
cd abware-leaderboard
npm install
npm run dev
```

Or build and run the production preview:

```bash
npm run build
npm run preview -- --port 4173 --host
```

Windows users can also double-click `Start-Leaderboard.bat`.

Default Instructor PIN: **`1337`** (you can change it anytime under **Backup & PIN**).

## Author

**[Ashim M N](https://www.linkedin.com/in/ashim-m-n)**
