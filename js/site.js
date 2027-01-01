(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = n => Math.min(1, Math.max(0, n));

  // Header: transparent at the top, a soft fade once content passes under it
  const head = $('.head');
  const onScroll = () => head.classList.toggle('away', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Supporter loop: a second copy makes it seamless
  $$('.track').forEach(t => {
    const copy = t.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    t.append(copy);
  });

  // 3D animation: plays slowly, rests on the last frame, dissolves back to the first, repeats
  const video = $('.scene video'), hero = $('.hero'), toggles = $$('[data-motion]');
  let paused = reduce, inView = true, timer;
  const play = () => { if (video && !paused && inView) { video.playbackRate = 0.7; video.play().catch(() => {}); } };
  if (video) {
    video.addEventListener('ended', () => {
      timer = setTimeout(() => {
        video.classList.add('rest');
        timer = setTimeout(() => { video.currentTime = 0; video.classList.remove('rest'); timer = setTimeout(play, 1700); }, 1700);
      }, 2600);
    });
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) { if (!video.ended) play(); } else video.pause();
    }).observe(video);
    // Some browsers hold autoplay until the first touch or key
    ['pointerdown', 'keydown'].forEach(n => addEventListener(n, () => { if (video.paused && !video.ended) play(); }, { once: true }));
    requestAnimationFrame(() => hero.classList.add('on'));
  }

  // Headline: hover or tap sends the light through the letters again
  const h1 = $('.hero h1');
  if (h1 && !reduce) {
    h1.addEventListener('animationend', () => { h1.classList.remove('glint'); h1.classList.add('done'); });
    const glint = () => { if (h1.classList.contains('done') && !paused) h1.classList.add('glint'); };
    h1.addEventListener('pointerenter', glint);
    h1.addEventListener('pointerdown', glint);
  }

  // One control pauses everything that moves by itself (WCAG 2.2.2)
  const show = () => {
    document.body.classList.toggle('still', paused);
    toggles.forEach(b => { b.setAttribute('aria-pressed', paused); b.querySelector('b').textContent = paused ? 'Play motion' : 'Pause motion'; });
  };
  toggles.forEach(b => b.addEventListener('click', () => {
    paused = !paused; show();
    if (!video) return;
    if (paused) { clearTimeout(timer); video.pause(); }
    else { if (video.ended) video.currentTime = 0; video.classList.remove('rest'); play(); }
  }));
  show();

  // Section lines: the star follows the scroll, gently behind it.
  // Each line's run is fitted to the scroll that is really available, so every star
  // has finished its journey when the page reaches the bottom.
  const slits = $$('.slit').map(el => ({ el, now: 0 }));
  const set = (s, x) => {
    s.el.style.setProperty('--x', x.toFixed(4));
    s.el.style.setProperty('--o', clamp(Math.min(x, 1 - x) * 9).toFixed(3));
    s.el.style.setProperty('--t', clamp(x * 7).toFixed(3));
  };
  if (reduce) slits.forEach(s => set(s, 1));
  else {
    let last = performance.now();
    const frame = t => {
      const k = 1 - Math.exp(-Math.min(t - last, 60) / 480); last = t;
      const h = innerHeight, max = document.documentElement.scrollHeight - h;
      if (!paused) slits.forEach(s => {
        const top = s.el.getBoundingClientRect().top + scrollY;
        const from = Math.max(0, top - h), to = Math.min(max, top - h * 0.14);
        const goal = scrollY >= max - 2 ? 1 : clamp((scrollY - from) / Math.max(1, to - from));
        s.now += (goal - s.now) * k;
        if (Math.abs(goal - s.now) < 0.0008) s.now = goal;
        set(s, s.now);
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Shooting star on buttons: the logo's star leads a violet line right to left over the
  // top edge, round the corner, and fades. One pass per hover, focus or tap.
  const STAR = 'M-20,-4c1.95,0,3.91-.21,5.66-1.07 4.87-2.4,10.85-8.17,11.27-21.93h6c.21,6.48,2.17,18.08,11.57,22.16 1.56.68,3.27.84,4.98.83v8c-1.71,0-3.43.16-5,.83-9.4,4.08-11.36,15.68-11.57,22.17h-6c-.42-13.76-6.4-19.52-11.27-21.93-1.75-.86-3.72-1.07-5.66-1.07z';
  if (!reduce) $$('.btn').forEach(b => {
    b.insertAdjacentHTML('beforeend', `<svg class="shoot" aria-hidden="true"><path class="t1"/><path class="t2"/><path class="t3"/><path class="s" d="${STAR}"/></svg>`);
    const svg = b.lastElementChild, [a, m, c, star] = svg.children;
    let raf = 0;
    const run = () => {
      if (raf) return;
      const w = b.offsetWidth, h = b.offsetHeight, r = 8;
      const d = `M${w - r},0H${r}A${r},${r} 0 0 0 0,${r}V${h - r}A${r},${r} 0 0 0 ${r},${h}H${w - r}`;
      [a, m, c].forEach(p => p.setAttribute('d', d));
      const len = a.getTotalLength(), t0 = performance.now(), time = 1700;
      const step = now => {
        const t = clamp((now - t0) / time), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        const at = e * len * .82, p = a.getPointAtLength(at), glow = Math.sin(Math.PI * t) ** .7;
        [[a, 64], [m, 40], [c, 16]].forEach(([el, L]) => {
          el.style.strokeDasharray = `${L} 9999`; el.style.strokeDashoffset = L - at;
        });
        star.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${(.16 + glow * .1).toFixed(3)})`);
        svg.style.opacity = glow.toFixed(3);
        raf = t < 1 ? requestAnimationFrame(step) : 0;
      };
      raf = requestAnimationFrame(step);
    };
    b.addEventListener('pointerenter', run);
    b.addEventListener('pointerdown', run);
    b.addEventListener('focus', () => b.matches(':focus-visible') && run());
  });

  // Team profiles
  const dlg = $('dialog');
  if (dlg) {
    $$('[data-profile]').forEach(b => b.addEventListener('click', () => {
      const c = b.closest('.card'), q = s => dlg.querySelector(s);
      q('img').src = c.querySelector('img').src;
      q('h3').textContent = c.querySelector('h3').textContent;
      q('.role').textContent = c.querySelector('.role').textContent;
      q('.bio').textContent = c.parentElement.querySelector('.full').textContent;
      dlg.showModal();
    }));
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  }
})();
