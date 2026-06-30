(() => {
  const desktop = document.getElementById('desktop');
  const tasks = document.getElementById('tasks');
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  let zTop = 10;
  let cascade = 0;
  const opened = new Set();
  let breakout = null;

  /* ---------- open external / pdf / window ---------- */
  function handleTrigger(el) {
    const win = el.dataset.window;
    const link = el.dataset.link;
    const pdf = el.dataset.pdf;
    if (link) { window.open(link, '_blank', 'noopener'); return; }
    if (pdf) { window.open(pdf, '_blank', 'noopener'); return; }
    if (win) openWindow('win-' + win);
  }

  /* ---------- window manager ---------- */
  function openWindow(id) {
    const win = document.getElementById(id);
    if (!win) return;
    if (win.hidden) {
      win.hidden = false;
      if (!opened.has(id)) {
        opened.add(id);
        // cascade initial position
        const w = parseInt(win.dataset.w || '480', 10);
        win.style.width = w + 'px';
        if (window.innerWidth > 640) {
          win.style.left = (96 + cascade * 26) + 'px';
          win.style.top = (54 + cascade * 26) + 'px';
          cascade = (cascade + 1) % 6;
        }
        addTask(id);
      }
    }
    win.dataset.min = '';
    focusWindow(id);
    if (id === 'win-game' && breakout) breakout.open();
  }

  function focusWindow(id) {
    document.querySelectorAll('.window').forEach((w) => w.classList.remove('active'));
    const win = document.getElementById(id);
    win.classList.add('active');
    win.style.zIndex = ++zTop;
    updateTasks(id);
  }

  function closeWindow(id) {
    const win = document.getElementById(id);
    win.hidden = true;
    win.classList.remove('active', 'maximized');
    win.removeAttribute('style');
    opened.delete(id);
    const t = tasks.querySelector('[data-for="' + id + '"]');
    if (t) t.remove();
    if (id === 'win-game' && breakout) breakout.stop();
  }

  function minimizeWindow(id) {
    const win = document.getElementById(id);
    win.hidden = true;
    win.dataset.min = '1';
    win.classList.remove('active');
    updateTasks(null);
    if (id === 'win-game' && breakout) breakout.stop();
  }

  function toggleMax(id) {
    const win = document.getElementById(id);
    if (win.classList.toggle('maximized')) {
      win._prev = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
      win.style.left = '0px'; win.style.top = '0px';
      win.style.width = '100%'; win.style.height = (desktop.clientHeight) + 'px';
    } else if (win._prev) {
      Object.assign(win.style, win._prev);
      win.style.height = '';
    }
    focusWindow(id);
  }

  /* ---------- taskbar ---------- */
  function addTask(id) {
    const win = document.getElementById(id);
    const btn = document.createElement('button');
    btn.className = 'task';
    btn.dataset.for = id;
    btn.innerHTML = '<span>' + (win.dataset.title || 'Window') + '</span>';
    btn.addEventListener('click', () => {
      const w = document.getElementById(id);
      if (w.hidden || w.dataset.min === '1') { openWindow(id); }
      else if (w.classList.contains('active')) { minimizeWindow(id); }
      else { focusWindow(id); }
    });
    tasks.appendChild(btn);
  }
  function updateTasks(activeId) {
    tasks.querySelectorAll('.task').forEach((t) => {
      t.classList.toggle('active', t.dataset.for === activeId);
    });
  }

  /* ---------- dragging ---------- */
  function makeDraggable(win) {
    const title = win.querySelector('.title');
    let sx, sy, ox, oy, dragging = false;
    title.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tb')) return;
      if (win.classList.contains('maximized')) return;
      dragging = true;
      focusWindow(win.id);
      const r = win.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      title.setPointerCapture(e.pointerId);
    });
    title.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      let nx = ox + (e.clientX - sx);
      let ny = oy + (e.clientY - sy);
      nx = Math.max(0, Math.min(nx, window.innerWidth - 60));
      ny = Math.max(0, Math.min(ny, desktop.clientHeight - 24));
      win.style.left = nx + 'px';
      win.style.top = ny + 'px';
    });
    const end = (e) => { dragging = false; try { title.releasePointerCapture(e.pointerId); } catch (_) {} };
    title.addEventListener('pointerup', end);
    title.addEventListener('pointercancel', end);
  }

  document.querySelectorAll('.window').forEach((win) => {
    makeDraggable(win);
    win.addEventListener('pointerdown', () => focusWindow(win.id), true);
    win.querySelectorAll('.tb').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = b.dataset.act;
        if (act === 'close') closeWindow(win.id);
        else if (act === 'min') minimizeWindow(win.id);
        else if (act === 'max') toggleMax(win.id);
      });
    });
  });

  /* ---------- desktop icons ---------- */
  document.querySelectorAll('#icons .icon').forEach((icon) => {
    icon.addEventListener('click', () => {
      document.querySelectorAll('#icons .icon').forEach((i) => i.classList.remove('selected'));
      icon.classList.add('selected');
      if (isTouch) handleTrigger(icon);
    });
    if (!isTouch) icon.addEventListener('dblclick', () => handleTrigger(icon));
    icon.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleTrigger(icon); }
    });
  });
  // clicking empty desktop clears selection
  desktop.addEventListener('pointerdown', (e) => {
    if (e.target === desktop || e.target.id === 'icons') {
      document.querySelectorAll('#icons .icon').forEach((i) => i.classList.remove('selected'));
    }
  });

  /* ---------- start menu ---------- */
  const startBtn = document.getElementById('startBtn');
  const startMenu = document.getElementById('startMenu');
  function toggleStart(force) {
    const show = force !== undefined ? force : startMenu.hidden;
    startMenu.hidden = !show;
    startBtn.classList.toggle('open', show);
    startBtn.setAttribute('aria-expanded', String(show));
    if (!show) {
      startMenu.querySelectorAll('.submenu').forEach((s) => (s.hidden = true));
      startMenu.querySelectorAll('.sub-toggle').forEach((t) => t.setAttribute('aria-expanded', 'false'));
    }
  }
  startBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });
  startMenu.querySelectorAll('button').forEach((b) => {
    if (b.id === 'shutdown') return;
    if (b.classList.contains('sub-toggle')) {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const sub = b.parentElement.querySelector('.submenu');
        const show = sub.hidden;
        sub.hidden = !show;
        b.setAttribute('aria-expanded', String(show));
      });
      return;
    }
    b.addEventListener('click', () => { handleTrigger(b); toggleStart(false); });
  });
  document.addEventListener('click', (e) => {
    if (!startMenu.hidden && !startMenu.contains(e.target) && e.target !== startBtn && !startBtn.contains(e.target)) {
      toggleStart(false);
    }
  });

  /* ---------- shut down (easter egg) ---------- */
  document.getElementById('shutdown').addEventListener('click', () => {
    toggleStart(false);
    const s = document.createElement('div');
    s.className = 'shutdown-screen';
    s.innerHTML = '<div class="msg">It is now safe to close this tab.<b>…but you could just email me instead. Click anywhere to go back.</b></div>';
    s.addEventListener('click', () => s.remove());
    document.body.appendChild(s);
  });

  /* ---------- clock ---------- */
  function tick() {
    const d = new Date();
    let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    document.getElementById('clock').textContent = h + ':' + m + ' ' + ap;
  }
  tick(); setInterval(tick, 10000);

  /* ---------- Breakout ---------- */
  function createBreakout() {
    const cv = document.getElementById('g-canvas');
    if (!cv) return null;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const scoreEl = document.getElementById('g-score');
    const livesEl = document.getElementById('g-lives');
    const msgEl = document.getElementById('g-msg');
    const gameWin = document.getElementById('win-game');

    const cols = 8, rows = 4, gap = 5, brickH = 16, topPad = 26;
    const colors = ['#c5512b', '#d8a200', '#2f6f63', '#000080'];
    const keys = {};
    const pad = { w: 64, h: 9, speed: 6, x: 0 };
    const ball = { x: 0, y: 0, dx: 0, dy: 0, r: 5, live: false };
    let brickW = 0, bricks = [], score = 0, lives = 3, over = false, won = false, inited = false;
    let raf = null, running = false;

    const hud = () => { scoreEl.textContent = score; livesEl.textContent = lives; };
    const msg = (t) => { msgEl.textContent = t; };

    function buildBricks() {
      bricks = [];
      brickW = (W - gap * (cols + 1)) / cols;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          bricks.push({ x: gap + c * (brickW + gap), y: topPad + r * (brickH + gap), alive: true, color: colors[r % colors.length] });
    }
    function resetBall() { ball.live = false; ball.x = pad.x + pad.w / 2; ball.y = H - 22 - ball.r; ball.dx = 0; ball.dy = 0; }
    function reset(full) {
      if (full) { score = 0; lives = 3; }
      over = false; won = false; buildBricks();
      pad.x = (W - pad.w) / 2; resetBall(); hud();
      msg('Click the board or press Space to launch  ·  ← →  or mouse to move');
    }
    function launch() {
      if (over || won) { reset(true); return; }
      if (!ball.live) { ball.live = true; ball.dx = (Math.random() < .5 ? -1 : 1) * 2.6; ball.dy = -4.2; msg(''); }
    }
    function step() {
      pad.x += ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * pad.speed;
      pad.x = Math.max(0, Math.min(pad.x, W - pad.w));
      if (!ball.live) { ball.x = pad.x + pad.w / 2; ball.y = H - 22 - ball.r; return; }
      ball.x += ball.dx; ball.y += ball.dy;
      if (ball.x < ball.r) { ball.x = ball.r; ball.dx = -ball.dx; }
      if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.dx = -ball.dx; }
      if (ball.y < ball.r) { ball.y = ball.r; ball.dy = -ball.dy; }
      const py = H - pad.h - 6;
      if (ball.dy > 0 && ball.y + ball.r >= py && ball.y + ball.r <= py + pad.h + 8 && ball.x >= pad.x && ball.x <= pad.x + pad.w) {
        ball.y = py - ball.r;
        const hit = (ball.x - (pad.x + pad.w / 2)) / (pad.w / 2);
        const speed = Math.min(7, Math.hypot(ball.dx, ball.dy) + .12);
        const ang = hit * 1.05;
        ball.dx = speed * Math.sin(ang);
        ball.dy = -Math.abs(speed * Math.cos(ang)) || -3;
      }
      for (const b of bricks) {
        if (!b.alive) continue;
        if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + brickW && ball.y + ball.r > b.y && ball.y - ball.r < b.y + brickH) {
          b.alive = false; score += 10; hud(); ball.dy = -ball.dy; break;
        }
      }
      if (bricks.every((b) => !b.alive)) { won = true; msg('You win! 🎉  Click or press Space to play again'); }
      if (ball.y - ball.r > H) {
        lives--; hud();
        if (lives <= 0) { over = true; msg('Game over.  Click or press Space to restart'); }
        else resetBall();
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, brickW, brickH);
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.strokeRect(b.x + .5, b.y + .5, brickW - 1, brickH - 1);
      }
      ctx.fillStyle = '#c0c0c0'; ctx.fillRect(pad.x, H - pad.h - 6, pad.w, pad.h);
      ctx.strokeStyle = '#000'; ctx.strokeRect(pad.x + .5, H - pad.h - 5.5, pad.w - 1, pad.h - 1);
      ctx.fillStyle = '#101010'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    }
    function loop() { if (!running) return; if (!over && !won) step(); draw(); raf = requestAnimationFrame(loop); }
    function start() { if (running) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; }

    function onKey(e, down) {
      if (gameWin.hidden) return;
      if (e.key === 'ArrowLeft') { keys.left = down; e.preventDefault(); }
      else if (e.key === 'ArrowRight') { keys.right = down; e.preventDefault(); }
      else if (down && e.key === ' ') { launch(); e.preventDefault(); }
    }
    document.addEventListener('keydown', (e) => onKey(e, true));
    document.addEventListener('keyup', (e) => onKey(e, false));
    function moveTo(clientX) {
      const r = cv.getBoundingClientRect();
      pad.x = (clientX - r.left) * (W / r.width) - pad.w / 2;
      pad.x = Math.max(0, Math.min(pad.x, W - pad.w));
    }
    cv.addEventListener('mousemove', (e) => moveTo(e.clientX));
    cv.addEventListener('click', () => { launch(); });
    cv.addEventListener('touchstart', (e) => { e.preventDefault(); if (e.touches[0]) moveTo(e.touches[0].clientX); launch(); }, { passive: false });
    cv.addEventListener('touchmove', (e) => { e.preventDefault(); if (e.touches[0]) moveTo(e.touches[0].clientX); }, { passive: false });

    return {
      open() { if (!inited) { reset(true); inited = true; } start(); },
      stop
    };
  }
  breakout = createBreakout();

  /* ---------- boot splash, then open About ---------- */
  const boot = document.getElementById('boot');
  let booted = false;
  function finishBoot() {
    if (booted) return;
    booted = true;
    boot.classList.add('hide');
    setTimeout(() => { boot.hidden = true; }, 600);
    openWindow('win-about');
  }
  boot.addEventListener('click', finishBoot);

  window.addEventListener('load', () => {
    if (sessionStorage.getItem('dd98_booted')) {
      boot.hidden = true; boot.classList.add('hide');
      openWindow('win-about');
    } else {
      sessionStorage.setItem('dd98_booted', '1');
      setTimeout(finishBoot, 2600);
    }
  });
})();
