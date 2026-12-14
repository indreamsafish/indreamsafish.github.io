(() => {
  const get = id => document.getElementById(id);
  const root = document.documentElement;
  const header = document.querySelector('.bar');
  const nav = get('navigation');

  function save(key, value) {
    try { localStorage.setItem('lw.' + key, value); } catch {}
  }

  // Chinese text and links in the HTML also work without JavaScript.
  function initLanguage() {
    const english = get('language');
    const chinese = get('chinese');
    const text = [...document.querySelectorAll('[data-en]')]
      .map(node => [node, node.textContent, node.dataset.en]);
    const labels = [...document.querySelectorAll('[data-label]')]
      .map(node => [node, node.getAttribute('aria-label'), node.dataset.label]);
    const urls = [...document.querySelectorAll('[data-href-en]')]
      .map(node => [node, node.getAttribute('href'), node.dataset.hrefEn]);

    function setLanguage(en) {
      root.lang = en ? 'en' : 'zh-CN';
      for (const [node, zh, translated] of text) node.textContent = en ? translated : zh;
      for (const [node, zh, translated] of labels) node.setAttribute('aria-label', en ? translated : zh);
      for (const [node, zh, translated] of urls) node.setAttribute('href', en ? translated : zh);
      english.setAttribute('aria-pressed', String(en));
      chinese.setAttribute('aria-pressed', String(!en));
      for (const button of [get('theme'), get('copy')]) {
        if (button) button.title = button.getAttribute('aria-label');
      }
      if (get('notice')) get('notice').textContent = '';
    }

    let preferEnglish = false;
    try { preferEnglish = localStorage.getItem('lw.lang') === 'en'; } catch {}
    setLanguage(preferEnglish);
    for (const button of [chinese, english]) {
      button.addEventListener('click', () => {
        setLanguage(button === english);
        save('lang', root.lang);
      });
    }
  }

  function initTheme() {
    const theme = get('theme');
    const color = document.querySelector('meta[name="theme-color"]');
    function setTheme(dark) {
      theme.setAttribute('aria-pressed', String(dark));
      root.dataset.theme = dark ? 'dark' : 'light';
      color.content = getComputedStyle(root).getPropertyValue('--page').trim();
    }
    setTheme(root.dataset.theme === 'dark');
    theme.addEventListener('click', () => {
      setTheme(root.dataset.theme !== 'dark');
      save('theme', root.dataset.theme);
    });
  }

  function initMenu() {
    const menu = get('menu');
    function setMenu(open) {
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    }
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      setMenu(open);
      if (open) nav.querySelector('a')?.focus({preventScroll:true});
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
  }

  function initEmailCopy() {
    const copy = get('copy');
    const notice = get('notice');
    const email = get('email')?.querySelector('span');
    if (!copy || !notice || !email) return;
    const use = copy.querySelector('use');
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
      const en = root.lang === 'en';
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
  }

  // Read the section list from the menu. Ignore external links and missing targets.
  function initScroll() {
    const links = [header.querySelector('.brand'), ...nav.querySelectorAll('a[href^="#"]')]
      .filter(link => get(link.hash.slice(1)));
    const sections = links.map(link => get(link.hash.slice(1)));
    const flight = get('flight');
    const billiards = document.querySelector('.billiards')?.closest('.block');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const progress = get('reading-progress');
    const paper = document.querySelector('.paper');
    const route = get('flight-route');
    const routeLength = route?.getTotalLength();
    const glider = get('glider');
    const trail = get('trail-ink');
    const eight = get('eight-ball');
    const nine = get('nine-ball');
    const accent = get('ball-accent');
    const clamp = value => Math.min(1, Math.max(0, value));

    function drawFlight(fraction) {
      if (!flight || !glider || !trail || !routeLength) return;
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
      if (!eight || !nine || !accent) return;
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
      drawFlight(moving && flightHeight ? clamp(y / Math.min(flightHeight, limit)) : 0);

      // Even the last card must be fully visible at the end of a short page.
      for (let i = 1; i < sections.length; i++) {
        const visible = innerHeight - tops[i];
        const finish = Math.min(185, innerHeight * .25, visible + limit - y);
        const t = moving && finish > 0 ? clamp((visible - 20) / Math.max(1, finish - 20)) : 1;
        const eased = t * t * (3 - 2 * t);
        sections[i].style.setProperty('--arrival', eased);
        if (sections[i] === billiards) drawBilliards(t);
      }
    }

    let current = links[0];
    let scheduled = false;
    function trackSection() {
      scheduled = false;
      const barHeight = header.offsetHeight;
      const tops = sections.map(section => section.getBoundingClientRect().top);
      const limit = Math.max(0, root.scrollHeight - innerHeight);
      const y = Math.max(0, Math.min(scrollY, limit));
      const line = barHeight + Math.min(112, innerHeight * .15);
      let active = 0;
      for (let i = 1; i < sections.length; i++) {
        if (tops[i] <= line) active = i;
      }
      // Near the bottom, multiple anchors can have the same scroll position.
      if (y >= limit - 3) {
        const target = links.findIndex(a => a.hash === location.hash);
        active = target > 0 && tops[target] >= barHeight - 2
          ? target : (y > 0 ? links.length - 1 : 0);
      }
      updateScene(y, limit, tops, flight?.offsetHeight);
      if (current !== links[active]) {
        current.removeAttribute('aria-current');
        current = links[active];
        current.setAttribute('aria-current', 'location');
      }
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
  }

  initLanguage();
  initTheme();
  if (nav && get('menu')) initMenu();
  initEmailCopy();
  if (nav && get('reading-progress')) initScroll();
})();
