# dillon-98.github.io

A Windows 98-themed version of my personal site. Each desktop icon opens a draggable
window; there's a boot splash, a working taskbar and Start menu, and a playable Breakout
game under Start → Games.

Static HTML, CSS, and vanilla JavaScript. No build step.

## Files

```
index.html    Desktop, windows, taskbar, boot splash
styles.css    Styles
script.js     Window manager, Start menu, Breakout, boot logic
assets/       Profile photo and résumé PDF
```

## Run locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000.
