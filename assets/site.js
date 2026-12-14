(() => {
  const get = id => document.getElementById(id);
  const root = document.documentElement;
  const lang = get('language');
  const theme = get('theme');
  const flight = get('flight');
  const copy = get('copy');
  const notice = get('notice');
  const use = copy.querySelector('use');
  const email = get('email').querySelector('span');

  function save(key, value) {
    try { localStorage.setItem('lw.' + key, value); } catch {}
  }

  // The original Chinese content doubles as a no-script fallback.
  const strings = [...document.querySelectorAll('[data-en]')].map(node => [node, node.textContent, node.dataset.en]);
  const labels = [...document.querySelectorAll('[data-label]')].map(node => [node, node.getAttribute('aria-label'), node.dataset.label]);
  function setLanguage(en) {
    root.lang = en ? 'en' : 'zh-CN';
    for (const [node, zhText, enText] of strings) node.textContent = en ? enText : zhText;
    for (const [node, zhLabel, enLabel] of labels) node.setAttribute('aria-label', en ? enLabel : zhLabel);
    lang.setAttribute('aria-pressed', String(en));
    get('chinese').setAttribute('aria-pressed', String(!en));
    copy.title = copy.getAttribute('aria-label');
    document.querySelector('.school').href = en ? 'https://en.uestc.edu.cn/' : 'https://www.uestc.edu.cn/';
    theme.title = theme.getAttribute('aria-label');
    flight.title = flight.getAttribute('aria-label');
    notice.textContent = '';
  }
  let en = false;
  try { en = localStorage.getItem('lw.lang') === 'en'; } catch {}
  setLanguage(en);
  for (const button of [get('chinese'), lang]) {
    button.addEventListener('click', () => {
      en = button === lang;
      setLanguage(en);
      save('lang', root.lang);
    });
  }

  function setTheme(dark) {
    theme.setAttribute('aria-pressed', String(dark));
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111a2b' : '#f5f8fc';
  }
  setTheme(root.dataset.theme === 'dark');
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    save('theme', root.dataset.theme);
  });

  const menu = get('menu');
  const nav = get('navigation');
  const header = document.querySelector('.bar');
  const links = [header.querySelector('.brand'), ...nav.querySelectorAll('a')];
  const sections = links.map(a => get(a.hash.slice(1)));
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open) links[1].focus({preventScroll:true});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && nav.classList.contains('open')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));

  let scheduled = false;
  function trackSection() {
    scheduled = false;
    const line = header.offsetHeight + Math.min(112,innerHeight * .15);
    let active = 0;
    for (let i=1; i<sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= line) active = i;
    }
    // Near the bottom, multiple anchors can have the same scroll position.
    if (innerHeight + scrollY >= root.scrollHeight - 3) {
      const target = links.findIndex(a => a.hash === location.hash);
      active = target > 0 && sections[target].getBoundingClientRect().top >= header.offsetHeight - 2
        ? target : (scrollY > 0 ? links.length - 1 : 0);
    }
    links.forEach((a,i) => {
      if (active === i) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  function requestUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(trackSection);
  }
  for (const event of ['scroll','resize','load','hashchange']) {
    window.addEventListener(event, requestUpdate, {passive:true});
  }
  if ('ResizeObserver' in window) new ResizeObserver(requestUpdate).observe(document.body);
  requestUpdate();

  // The paper plane and the dashed line use the same SVG path.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const route = get('flight-route');
  const length = route.getTotalLength();
  let flightAnimations = [];
  let observer;

  function takeOff() {
    if (reduced.matches || flightAnimations.some(a => a.playState === 'running')) return;
    // Time, distance along the loop, angle of the fold, and scale.
    const stops = [
      [0, 0, 76, .23], [.09, .13, 42, .27], [.18, .25, 13, .29],
      [.26, .35, -12, .27], [.34, .44, -54, .22], [.42, .52, -114, .19],
      [.49, .58, -178, .18], [.56, .65, -239, .2], [.63, .73, -306, .25],
      [.7, .82, -340, .37], [.78, .92, -365, .66], [.87, .985, -364, .94],
      [.93, 1, -359, 1.025], [1, 1, -360, 1]
    ];
    const timing = {duration:2050, easing:'linear'};
    const planeFrames = stops.map(([offset, distance, angle, scale]) => {
      const {x, y} = route.getPointAtLength(distance * length);
      const dx = distance === 1 ? 0 : x - 185;
      const dy = distance === 1 ? 0 : y - 210;
      return {offset, transform:`translate(${dx}px, ${dy}px) rotate(${angle}deg) scale(${scale})`};
    });
    const trailFrames = stops.map(([offset, distance]) => ({
      offset, strokeDasharray:`${distance * length}px ${length + 1}px`
    }));
    // Keep the small plane visible at the tightest part of the loop.
    const outlineFrames = stops.map(([offset, , , scale]) => ({
      offset, strokeWidth:Math.max(3.5, 1.8 / scale)
    }));
    flightAnimations = [
      get('glider').animate(planeFrames, timing),
      get('glider').firstElementChild.animate(outlineFrames, timing),
      get('trail-ink').animate(trailFrames, timing),
      get('flight-marks').animate([
        {opacity:0}, {offset:.86, opacity:0}, {offset:.94, opacity:1}, {opacity:1}
      ], timing)
    ];
  }

  function configureMotion() {
    observer?.disconnect();
    flight.disabled = reduced.matches || !flight.animate;
    if (flight.disabled) {
      flightAnimations.forEach(a => a.cancel());
      return;
    }
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('appeared');
        observer.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -28px 0px'});
    for (const block of document.querySelectorAll('.block')) {
      if (block.getBoundingClientRect().top >= innerHeight - 28) observer.observe(block);
    }
  }
  configureMotion();
  reduced.addEventListener('change', configureMotion);
  flight.addEventListener('click', takeOff);
  if (!flight.disabled && flight.getBoundingClientRect().bottom > 0) takeOff();

  let clearMessage;
  copy.addEventListener('click', async () => {
    clearTimeout(clearMessage);
    let copied = false;
    try {
      await navigator.clipboard.writeText(email.textContent);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
    }
    if (copied) {
      use.setAttribute('href', '#i-check');
      notice.textContent = en ? 'Email copied' : '邮箱已复制';
    } else {
      notice.textContent = en ? 'Select the address to copy it' : '请手动复制选中的邮箱';
    }
    clearMessage = setTimeout(() => {
      use.setAttribute('href', '#i-copy');
      notice.textContent = '';
    }, copied ? 1800 : 4000);
  });
})();
