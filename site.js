const clamp = (x) => Math.max(0, Math.min(1, x));
const span = (x, a, b) => clamp((x - a) / (b - a));
const ease = (x) => x * x * (3 - 2 * x);
const out = (x) => 1 - Math.pow(1 - x, 3);
const mix = (a, b, t) => a + (b - a) * t;

class Site {
  constructor() {
    this.timers = [];
    this.open = false;
    this.busy = false;
    document.querySelectorAll('[data-ref]').forEach((el) => { this[el.dataset.ref] = el; });
    this.menu = document.querySelector('[data-if="open"]');
    this.burger = document.querySelector('[aria-controls="menu"]');
    this.dots = document.querySelector('[data-if="typing"]');
    this.log = document.querySelector('[data-slot="thread"]');
    this.form = document.forms.contact;
    this.replay = () => { this.pop(); this.echo(this.hero); };
    this.frame = (now) => { this.draw(now); this.raf = requestAnimationFrame(this.frame); };
    [this.hero, this.contact].filter(Boolean).forEach((stage) => {
      for (let i = 1; i < 64; i++) stage.appendChild(stage.children[0].cloneNode(true));
    });
    const clicks = { toggle: () => this.setOpen(!this.open), close: () => this.setOpen(false), replay: this.replay };
    [0, 1, 2].forEach((i) => { clicks['len' + i + '.pick'] = () => this.setLen(i); });
    document.querySelectorAll('[data-click]').forEach((el) => el.addEventListener('click', clicks[el.dataset.click]));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) { this.setOpen(false); this.burger.focus(); } });
    this.form.addEventListener('submit', (e) => { e.preventDefault(); this.send(); });
  }
  setOpen(open) {
    this.open = open;
    this.menu.style.display = open ? 'contents' : 'none';
    this.burger.setAttribute('aria-expanded', String(open));
    this.burger.style.transform = open ? 'rotate(90deg)' : 'none';
  }
  setLen(len) {
    [0, 1, 2].forEach((i) => {
      const on = i === len, b = document.querySelector('[data-click="len' + i + '.pick"]');
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#0A7CFF' : '#E9E9EB';
      b.style.color = on ? '#FFFFFF' : '#000000';
      b.querySelector('svg').style.opacity = on ? '1' : '0';
      document.querySelectorAll('[data-if="len' + i + '.on"]').forEach((x) => { x.style.display = on ? 'contents' : 'none'; });
    });
  }
  say(who, text, link) {
    const el = document.getElementById('t-' + who).content.firstElementChild.cloneNode(true), t = el.querySelector('[data-text]');
    t.textContent = text;
    if (link) {
      const a = document.createElement('a');
      a.href = link; a.textContent = 'info@gotitnoworries.com'; a.style.color = '#FFFFFF';
      t.appendChild(a);
    }
    this.log.appendChild(el);
    while (this.log.children.length > 5) this.log.firstElementChild.remove();
  }
  typing(on) { this.busy = on; this.dots.style.display = on ? 'contents' : 'none'; }
  // Opens the visitor's own email app with their words already in it.
  send() {
    const input = this.form.elements.body, text = input.value.trim();
    if (!text || this.busy) return;
    const link = 'mailto:info@gotitnoworries.com?subject=' + encodeURIComponent('So, here’s the problem') + '&body=' + encodeURIComponent(text);
    input.value = '';
    this.say('mine', text);
    this.typing(true);
    window.location.href = link;
    this.later(() => {
      this.typing(false);
      this.say('theirs', 'Got It. No Worries.');
      this.echo(this.contact);
    }, 1100);
    this.later(() => this.say('theirs', 'Hit send in your email app. Didn’t open? ', link), 3400);
  }
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
  still() { return this.motion.matches; }
  start() {
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.scenes = Array.from(this.root.querySelectorAll('[data-scene]')).map((el) => {
      const parts = {};
      el.querySelectorAll('[data-e]').forEach((x) => { parts[x.dataset.e] = x; });
      return {
        el, parts, name: el.dataset.scene, tone: el.dataset.tone, play: Number(el.dataset.play) || 0,
        many: Array.from(el.querySelectorAll('[data-m]')), words: Array.from(el.querySelectorAll('[data-w]')),
        fades: Array.from(el.querySelectorAll('[data-fade]')), nums: Array.from(el.querySelectorAll('[data-n]')), at: null
      };
    });
    // A fixed shuffle, so the crowd thins out the same way in both directions.
    this.order = Array.from({ length: 200 }, (_, i) => ((i * 73 + 29) % 101) / 101);
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
    this.later(this.replay, 700);
  }
  // Every page reads one number: how many screens have been scrolled since it pinned.
  draw(now) {
    const H = window.innerHeight, W = document.documentElement.clientWidth, still = this.still();
    const glide = 1 - Math.exp(-Math.min(60, now - this.last) / 85);
    this.last = now;
    let tone = 'dark', plain = false;
    this.scenes.forEach((s) => {
      const box = s.el.getBoundingClientRect(), goal = -box.top / H;
      if (box.top <= 36 && box.bottom > 36) { tone = s.tone; plain = s.name === 'brands' || s.name === 'about'; }
      if (s.at === null || still || Math.abs(goal - s.at) > 2.5) s.at = goal;
      else s.at = Math.abs(goal - s.at) < 0.0005 ? goal : s.at + (goal - s.at) * glide;
      if (box.top > H * 1.3 || box.bottom < -H * 0.3) { if (s.parked) return; s.parked = true; } else s.parked = false;
      this['paint_' + s.name](s, s.at, W, H, still);
      if (s.parts.page) this.leave(s, still ? 0 : clamp(s.at - s.play - 0.15));
      if (s.name === 'hero' && s.at > 0.62) tone = box.bottom > 36 && box.top <= 36 && tone === 'dark' && s.tone === 'dark' ? 'light' : tone;
    });
    const color = this.open || tone === 'dark' ? '#000000' : '#FFFFFF';
    if (this.head && color !== this.color) { this.color = color; this.head.style.color = color; }
    if (this.head) this.head.style.backgroundColor = plain ? '#FFFFFF' : 'transparent';
    const d = document.scrollingElement || document.documentElement, max = d.scrollHeight - H;
    if (this.bar) this.bar.style.transform = 'scaleX(' + (max > 0 ? clamp(d.scrollTop / max) : 0) + ')';
  }
  // The page being covered steps back while the next one slides over it.
  leave(s, c) {
    const p = s.parts.page.style;
    p.transform = c ? 'scale(' + mix(1, 0.88, c) + ')' : 'none';
    p.borderRadius = c ? '0 0 ' + 40 * c + 'px ' + 40 * c + 'px' : '0';
    p.opacity = String(1 - 0.55 * c);
  }
  answer(s, q) {
    const r = s.parts.reply.style, t = out(q);
    r.opacity = String(clamp(q * 3));
    r.transformOrigin = '100% 100%';
    r.transform = 'translateY(' + mix(90, 0, t) + 'px) scale(' + mix(0.5, 1, t) + ')';
  }
  paint_hero(s, v, W, H, still) {
    const { zoom, name, say } = s.parts, z = ease(span(v, 0.05, 0.85));
    s.fades.forEach((f) => { const o = 1 - span(v, 0.02, 0.3); f.style.opacity = String(o); f.style.visibility = o ? 'visible' : 'hidden'; });
    const w = zoom.offsetWidth, h = zoom.offsetHeight;
    const full = Math.max(W / Math.max(1, w - h), H / h) * 1.5;
    let top = 0;
    for (let n = zoom; n && n !== s.parts.page; n = n.offsetParent) top += n.offsetTop;
    const lift = (H / 2 - (top + h / 2)) * z;
    zoom.style.transform = z ? 'translateY(' + lift + 'px) scale(' + Math.pow(full, z) + ')' : 'none';
    name.style.opacity = String(1 - span(z, 0.12, 0.5));
    if (this.hero) this.hero.style.opacity = String(1 - span(v, 0.02, 0.3));
    const on = v > 0.76;
    say.style.visibility = on ? 'visible' : 'hidden';
    say.style.opacity = on ? '1' : '0';
    const p = still ? 1 : span(v, 0.72, 2.25), n = s.words.length;
    s.words.forEach((word, i) => { word.style.opacity = String(mix(0.2, 1, clamp(p * (n + 3) - i))); });
  }
  paint_core(s, v, W, H, still) {
    const p = still ? 1 : clamp(v / s.play);
    s.many.forEach((m, i) => { m.style.opacity = String(1 - span(p, 0.08 + this.order[i] * 0.5, 0.16 + this.order[i] * 0.5)); });
    // One of the crowd stays, turns blue and comes forward.
    const r = s.parts.reply.style, t = ease(span(p, 0.5, 0.9)), show = span(p, 0.1, 0.3);
    r.opacity = String(show);
    r.transformOrigin = '50% 50%';
    r.transform = 'translate(' + mix(-W * 0.24, 0, t) + 'px,' + mix(-H * 0.3, 0, t) + 'px) scale(' + mix(0.16, 1, t) + ')';
  }
  paint_identity(s, v, W, H, still) {
    const p = still ? 1 : clamp(v / s.play), t = ease(span(p, 0.08, 0.62));
    const box = s.many[0].parentElement, bw = box.clientWidth, bh = box.clientHeight;
    s.many.forEach((m, i) => {
      const x = (Number(m.dataset.x) - 50) / 100 * bw * 0.96, y = (Number(m.dataset.y) - 50) / 100 * bh;
      const k = i ? mix(0.62, 0.8, t) : mix(0.62, 1.35, t);
      m.style.transform = 'translate(-50%,-50%) translate(' + x * (1 - t) + 'px,' + y * (1 - t) + 'px) rotate(' + Number(m.dataset.r) * (1 - t) + 'deg) scale(' + k + ')';
      m.style.opacity = String(i ? 1 - span(t, 0.72, 0.96) : 1);
    });
    this.answer(s, still ? 1 : span(p, 0.66, 0.9));
  }
  paint_ideas(s, v, W, H, still) {
    const p = still ? 0.6 : clamp(v / s.play), n = s.many.length;
    s.many.forEach((m, i) => {
      const a = out(span(p, i * 0.065, i * 0.065 + 0.12)), f = Math.pow(span(p, 0.66 + (n - i) * 0.015, 0.95), 2);
      const spin = (i % 2 ? 1 : -1) * (12 + i * 5);
      m.style.opacity = String(a);
      m.style.transform = 'translateY(' + (mix(80, 0, a) + f * H * 1.1) + 'px) rotate(' + f * spin + 'deg) scale(' + mix(0.6, 1, a) + ')';
    });
    this.answer(s, still ? 1 : span(p, 0.62, 0.86));
  }
  paint_ai(s, v, W, H, still) {
    const p = still ? 1 : clamp(v / s.play), t = ease(span(p, 0.42, 0.68));
    s.parts.ask.style.clipPath = 'inset(-20% ' + Math.round((1 - span(p, 0, 0.2)) * 23) / 23 * 100 + '% -20% 0)';
    s.many.forEach((m, i) => {
      const a = span(p, 0.2 + i * 0.05, 0.27 + i * 0.05);
      m.style.opacity = String(a);
      m.style.transform = 'translateY(' + (i + t) * 100 + '%)';
    });
    s.parts.you.style.transform = 'translateY(' + mix(420, 0, t) + '%)';
    const rank = mix(4.2, 0, t);
    s.nums.forEach((x, i) => { x.style.opacity = String(i < 3 ? span(p, 0.2 + i * 0.05, 0.27 + i * 0.05) : span(t, 0.2, 0.5)); x.style.color = Math.abs(rank - i) < 0.5 ? '#FFFFFF' : '#000000'; });
    this.answer(s, still ? 1 : span(p, 0.7, 0.92));
  }
  paint_retail(s, v, W, H, still) {
    const p = still ? 1 : clamp(v / s.play), t = ease(span(p, 0.12, 0.6));
    s.parts.left.style.transform = 'translateX(' + -101 * t + '%)';
    s.parts.right.style.transform = 'translateX(' + 101 * t + '%)';
    s.many.forEach((m, i) => {
      const a = out(span(p, 0.25 + (i % 7) * 0.05, 0.6 + (i % 7) * 0.05));
      m.style.transform = 'translateY(' + mix(H * 0.9, 0, a) + 'px) scale(' + mix(2, 1, a) + ')';
    });
    this.answer(s, still ? 1 : span(p, 0.68, 0.9));
  }
  paint_relevant(s, v, W, H, still) {
    const p = still ? 1 : clamp(v / s.play), n = s.many.length, at = span(p, 0.06, 0.66) * (n - 1);
    s.many.forEach((m, i) => {
      const d = i - at, near = Math.round(at) === i;
      m.style.opacity = near ? '1' : '0';
      m.style.transform = 'translateY(' + d * 34 + '%) scale(' + (1 - Math.abs(d) * 0.12) + ')';
    });
    this.answer(s, still ? 1 : span(p, 0.68, 0.9));
  }
  paint_brands(s, v, W) {
    const { r1, r2 } = s.parts, p = clamp((v + 0.6) / (s.play + 0.6));
    r1.style.transform = 'translateX(' + mix(W * 0.45, W * 0.94 - r1.offsetWidth, p) + 'px)';
    r2.style.transform = 'translateX(' + mix(W * 0.55 - r2.offsetWidth, W * 0.06, p) + 'px)';
  }
  paint_about(s, v, W, H, still) {
    const t = still ? 1 : out(clamp((v + 0.95) / 0.8));
    s.many.forEach((m, i) => { m.style.transform = t < 1 ? 'translateX(' + (i ? 1 : -1) * (1 - t) * W * 0.45 + 'px)' : 'none'; });
  }
  paint_contact(s, v, W, H, still) {
    const t = still ? 1 : ease(clamp((v + 0.95) / 0.9));
    s.el.style.clipPath = t < 1 ? 'inset(0 ' + mix(22, 0, t) + '% ' + mix(30, 0, t) + '% round ' + mix(56, 0, t) + 'px)' : 'none';
  }
  pop() {
    if (!this.main || this.still()) return;
    this.main.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.93)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
  }
  // iMessage "Echo": bubbles rush in from every depth, sweep across, then shrink to specks.
  echo(stage) {
    if (!stage || this.still()) return;
    const W = stage.clientWidth, H = stage.clientHeight, fit = Math.min(1, 0.36 + W / 2250);
    Array.from(stage.children).forEach((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight, r = Math.random;
      const near = i < 3 ? 0.9 + r() * 0.3 : 0.16 + Math.pow(r(), 1.6) * 0.62;
      const peak = near * fit;
      const cx = r() * W, cy = H * (0.06 + 0.94 * Math.pow(r(), 0.8));
      const dir = r() < 0.5 ? -1 : 1, reach = (0.18 + 0.4 * near) * W, a = r() * 6.28;
      const at = (dx, dy, s) => 'translate(' + (cx + dx - w / 2) + 'px,' + (cy + dy - h / 2) + 'px) scale(' + s + ')';
      el.style.zIndex = Math.round(near * 100);
      el.getAnimations().forEach((x) => x.cancel());
      el.animate([
        { transform: at(-dir * reach, Math.sin(a) * 90, peak * 0.55), opacity: 0 },
        { transform: at(-dir * reach * 0.55, Math.sin(a) * 50, peak * 0.8), opacity: 1, offset: 0.14 },
        { transform: at(0, 0, peak), opacity: 1, offset: 0.5 },
        { transform: at(dir * reach * 0.35, -Math.sin(a) * 60, peak * 0.3), opacity: 1, offset: 0.82 },
        { transform: at(dir * reach * 0.45, -Math.sin(a) * 80, 0.02), opacity: 0 }
      ], { duration: 1700 + r() * 1100, delay: r() * 1000, easing: 'linear' });
    });
  }
}

new Site().start();
