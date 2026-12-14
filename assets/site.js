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

  // Use the native scroll position as the only animation clock.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const progress = get('reading-progress');
  const paper = document.querySelector('.paper');
  const route = get('flight-route');
  const routeLength = route.getTotalLength();
  const glider = get('glider');
  const trail = get('trail-ink');
  const eight = get('eight-ball');
  const nine = get('nine-ball');
  const accent = get('ball-accent');
  const clamp = value => Math.min(1, Math.max(0, value));

  function drawFlight(fraction) {
    const distance = fraction * routeLength;
    const {x, y} = route.getPointAtLength(distance);
    const angle = 18 * Math.sin(Math.PI * fraction) - 13 * fraction;
    const scale = 1 - .74 * fraction;
    flight.style.setProperty('--ascent', fraction);
    // The tail of the plane is at (185, 210) in the illustration.
    glider.setAttribute('transform',
      `translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(-185 -210)`);
    trail.setAttribute('stroke-dasharray', `${distance} 500`);
  }

  function drawBilliards(fraction) {
    // The eight ball stops at contact and transfers its motion to the nine.
    const approach = clamp(fraction / .64);
    const roll = clamp((fraction - .64) / .36);
    eight.setAttribute('transform', `translate(${-24 + 17 * approach} 0) rotate(${26 * (approach - 1)} 61 54)`);
    nine.setAttribute('transform', `translate(${12 * roll} 0) rotate(${-34 + 26 * roll} 117 60)`);
    accent.setAttribute('opacity', clamp(roll * 3));
  }

  function updateScene(y, limit, tops, flightHeight) {
    const moving = !reduced.matches && limit > 0;
    const fraction = moving ? y / limit : 0;
    progress.style.transform = `translateX(${100 * (fraction - 1)}%)`;
    progress.style.opacity = clamp(fraction * 18);
    paper.style.setProperty('--paper-offset', (moving ? Math.min(y * .16, 60) : 0) + 'px');
    drawFlight(moving ? clamp(y / Math.min(flightHeight, limit)) : 0);

    // Even the last card must be fully visible at the end of a short page.
    for (let i = 1; i < sections.length; i++) {
      const visible = innerHeight - tops[i];
      const finish = Math.min(185, innerHeight * .25, visible + limit - y);
      const t = moving && finish > 0 ? clamp((visible - 20) / Math.max(1, finish - 20)) : 1;
      const eased = t * t * (3 - 2 * t);
      sections[i].style.setProperty('--arrival', eased);
      if (sections[i].id === 'hobbies') drawBilliards(t);
    }
  }

  let scheduled = false;
  function trackSection() {
    scheduled = false;
    const barHeight = header.offsetHeight;
    const tops = sections.map(section => section.getBoundingClientRect().top);
    const limit = Math.max(0, root.scrollHeight - innerHeight);
    const y = Math.max(0, Math.min(scrollY, limit));
    const line = barHeight + Math.min(112, innerHeight * .15);
    let active = 0;
    for (let i=1; i<sections.length; i++) {
      if (tops[i] <= line) active = i;
    }
    // Near the bottom, multiple anchors can have the same scroll position.
    if (y >= limit - 3) {
      const target = links.findIndex(a => a.hash === location.hash);
      active = target > 0 && tops[target] >= barHeight - 2
        ? target : (y > 0 ? links.length - 1 : 0);
    }
    updateScene(y, limit, tops, flight.offsetHeight);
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
  reduced.addEventListener('change', requestUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(requestUpdate).observe(document.body);
  requestUpdate();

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
