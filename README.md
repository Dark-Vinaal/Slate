<div align="center">

# Slate

**A sleek, obsidian-dark, Cursor-inspired To-Do List built with vanilla HTML, CSS, and JavaScript. Features an interactive WebGL2 CursorGrid backdrop, Orbitron & Space Mono typography, neon-glow metallic branding, drag-to-reorder tasks with a shredder dock, and 100% local persistence. Zero noise.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Storage](https://img.shields.io/badge/Storage-LocalStorage-10B981)
![Zero Dependencies](https://img.shields.io/badge/Build-Zero_Dependencies-6366F1)
![License](https://img.shields.io/badge/License-MIT-A855F7)

</div>

---

## Overview

> **Slate** keeps your tasks fast, private, and entirely on your machine with **zero accounts, backends, or build steps**. Designed inside a locked `100dvh` obsidian viewport with internal task scrolling, it pairs minimalist precision with tactile micro-interactions — from a flickering silver-grey neon header and paper-folding submit button to a bottom shredder drop zone for deleting tasks.

---

## Architecture

- **Front-End** — Pure vanilla HTML5, CSS3, and modular ES/IIFE JavaScript (no frameworks or bundlers required)
- **Persistence** — Origin-scoped `localStorage` (`todo.tasks`) with one-click full Slate data & cache wiping
- **Visual & Motion Modules** — Dedicated scripts under `app/` for the WebGL2 grid backdrop, animated list & shredder dock, note-taking applet, and paper-plane send animation

```text
Slate/
├── app/
│   ├── cursor-grid.js        # Interactive WebGL2/Canvas grid backdrop responding to pointer movement
│   ├── animated-list.js      # Drag-to-reorder handles (⠿) & bottom shredder slit drop zone
│   ├── sendit.js             # Paper-folding / flying submit button & #slate-title neon tilt/toggle
│   └── expanding-window.js   # Task note-taking modal with inline imploding caret
├── index.html                # Locked viewport layout, modals & inline SVG favicon
├── styles.css                # Obsidian-dark theme, Space Mono / Orbitron styling & neon glow
├── script.js                 # Core task CRUD, filtering, localStorage sync & modal logic
├── LICENSE.md                # MIT License
└── README.md
```

---

## Key Features

### Obsidian UI & Neon Branding
- **Silver-Grey Neon Heading:** Metallic vertical-gradient **SLATE** wordmark powered by `drop-shadow` glow, boot-up flicker intro, interactive 3D pointer tilt, and click-to-toggle power state.
- **Interactive CursorGrid Backdrop:** Subtle dark grid canvas that reacts smoothly to cursor movement across the viewport.
- **Locked `100dvh` Layout:** Keeps the header, composer, filter toolbar, and minimal credit footer pinned while the task list scrolls internally.
- **Inline SVG Favicon:** Matching dark silver-grey `S` tab icon embedded directly in `index.html` to eliminate 404 requests on static hosts.

### Tactile Task Interactions
- **Fold & Send Submit Button:** Submitting a task triggers a paper-folding SVG animation, flight transition, and animated emerald checkmark before resetting.
- **Drag-to-Reorder & Shredder Dock:** Reorder tasks smoothly using the drag handle (`⠿`), or drop them into the bottom shredder slit to delete with canvas particle effects.
- **Expanding Note-Taking Window:** Click any task to open a dark editor modal featuring an inline imploding text caret and persistent task notes (`Ctrl+Enter` to save, `Esc` to close).
- **Custom Obsidian Confirm Modal:** One-click **Delete all data** button safely wipes only Slate's origin-scoped `localStorage` and cache without affecting other websites.

---

## Storage & Privacy

**100% Local & Private** — No `.env` file, tracking, or external API calls.

| Mechanism | Purpose |
| --- | --- |
| **`localStorage` (`todo.tasks`)** | Persists all tasks, completion states, ordering, and attached notes locally |
| **Origin-Scoped Wipe** | Clears only Slate's local storage and cache via a custom confirmation modal |

---

## Live Demo

- View by clicking this " [Slate](https://dark-vinaal.github.io/Slate/) "

### Preview 

![Slate](https://github.com/Dark-Vinaal/Slate/blob/main/public/assets/Slate-home.png)
![Slate-Window](https://github.com/Dark-Vinaal/Slate/blob/main/public/assets/Slate-window.png)

---

## Deployment

- **Source Code:** Pure static files (`index.html`, `styles.css`, `script.js`, and `app/`).
- **Hosting:** Deployed directly on **GitHub Pages** (also works out of the box on **Netlify**, **Vercel**, or by opening `index.html` locally) — zero build steps or environment variables required.

---

## 📄 License

This project is released under the **Apache License 2.0**,

- ✔ You can use it
- ✔ You can modify it
- ✔ You can share it
- ✔ You can contribute
- ✔ Patent use is protected
- ℹ State any changes you make

---

## 👨‍💻 Author

**Vinaal R**

<p align="left">
  <a href="https://vinaalr.netlify.app/">
    <img src="https://img.shields.io/badge/View_Portfolio-111827?style=for-the-badge&logo=netlify&logoColor=00C7B7" alt="View Portfolio"/>
  </a>
  <a href="https://darkxzz.netlify.app/">
    <img src="https://img.shields.io/badge/Explore_Linktree-111827?style=for-the-badge&logo=linktree&logoColor=43E55E" alt="Explore Linktree"/>
  </a>
  <a href="https://www.linkedin.com/in/vinaal/">
    <img src="https://img.shields.io/badge/Connect_on_LinkedIn-111827?style=for-the-badge&logo=linkedin&logoColor=0A66C2" alt="Connect on LinkedIn"/>
  </a>
  <a href="https://github.com/Dark-Vinaal">
    <img src="https://img.shields.io/badge/Open_GitHub_Profile-111827?style=for-the-badge&logo=github&logoColor=A855F7" alt="Follow Me On GitHub Profile"/>
  </a>
</p>

---

> ⭐ *If you found this project useful, consider giving it a star and sharing it with fellow developers!*

---
