// Touch controls for phones and tablets: a virtual joystick, action buttons and shortcut buttons.
// Buttons send the same key events as a keyboard, so all game logic stays in one place.
(function () {
  const TC = G.touch = { enabled: false };
  G.joy = { x: 0, y: 0, active: false };

  TC.detect = () => matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  TC.pref = () => { try { return localStorage.getItem('hh-touch') || 'auto'; } catch (e) { return 'auto'; } };
  TC.setPref = v => { try { localStorage.setItem('hh-touch', v); } catch (e) { /* private mode */ } TC.apply(); };
  TC.apply = function () {
    const p = TC.pref();
    TC.enabled = p === 'on' || (p === 'auto' && TC.detect());
    document.body.classList.toggle('touch', TC.enabled);
    document.getElementById('touch').classList.toggle('hidden', !TC.enabled || !G.started);
  };

  const key = (k, type) => dispatchEvent(new KeyboardEvent(type || 'keydown', { key: k }));

  function build() {
    const root = document.getElementById('touch');
    root.innerHTML = `
      <div id="joy"><div id="joyKnob"></div></div>
      <div id="tbtns">
        <button class="tb big" data-k="e" data-hold="1" aria-label="Action">✋</button>
        <button class="tb mid" data-k="f" aria-label="Use or eat">🍴</button>
        <button class="tb mid" data-k="q" aria-label="Pick up">⤴</button>
      </div>
      <div id="tbar">
        <button class="tb sm" data-k="i" aria-label="Backpack">🎒</button>
        <button class="tb sm" data-k="c" aria-label="Structure Book">🔨</button>
        <button class="tb sm" data-k="r" aria-label="Recipes">📖</button>
        <button class="tb sm" data-k="j" aria-label="Journal">🗺</button>
        <button class="tb sm" data-k="escape" aria-label="Menu">☰</button>
      </div>`;
    // buttons
    root.querySelectorAll('.tb').forEach(b => {
      const k = b.dataset.k, hold = b.dataset.hold;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('down');
        if (G.ui.modalOpen && k !== 'escape' && k !== 'i') return;
        key(k);
        if (navigator.vibrate) navigator.vibrate(8);
      });
      const up = e => { b.classList.remove('down'); if (hold) key(k, 'keyup'); };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    });
    // joystick
    const base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    let id = null, cx = 0, cy = 0;
    const R = 52;
    const move = e => {
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const m = Math.min(1, d / R);
      G.joy.active = m > .18;
      G.joy.x = m > .18 ? dx / R : 0; G.joy.y = m > .18 ? dy / R : 0;
    };
    base.addEventListener('pointerdown', e => {
      e.preventDefault();
      id = e.pointerId;
      try { base.setPointerCapture(id); } catch (err) { /* synthetic or already-released pointer */ }
      const r = base.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e);
    });
    base.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    const end = e => { if (e.pointerId !== id) return; id = null; G.joy.active = false; G.joy.x = G.joy.y = 0; knob.style.transform = ''; };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }

  // stop the browser from scrolling / zooming the page while playing
  document.addEventListener('touchmove', e => { if (!e.target.closest('#mbody')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());

  TC.init = function () { build(); TC.apply(); addEventListener('resize', TC.apply); };
})();
