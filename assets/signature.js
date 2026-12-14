(() => {
  const signature = document.querySelector('.signature');
  const mask = document.getElementById('signature-ink');
  if (!signature || !mask || !Element.prototype.animate ||
      !CSS.supports('mask-image', 'url("#signature-ink")')) return;

  // Hand-drawn pen movements, in a 100-unit box per character.
  // Only the mask moves. The visible ink is the original browser text.
  const strokes = {
    不: ['M10 19Q45 19 88 14', 'M58 18Q39 58 5 75', 'M45 29Q51 36 48 92', 'M59 46Q78 56 90 70'],
    要: ['M19 17L81 12', 'M19 31L25 48', 'M21 32L79 27L70 45', 'M38 16L41 48', 'M58 15L53 45', 'M25 48L72 44', 'M43 48L32 70Q62 77 80 92', 'M61 54Q55 86 9 91', 'M6 62Q52 57 95 57'],
    忘: ['M44 5L53 15', 'M13 26Q52 26 86 20', 'M30 26L28 48Q46 44 80 44', 'M20 60L9 85', 'M29 57Q36 95 77 86L69 67', 'M43 54L58 67', 'M73 54L91 69'],
    记: ['M17 12L36 26', 'M8 44L28 39L24 84L38 68', 'M43 22L79 16L73 42', 'M49 46L79 42', 'M47 41L47 70Q45 90 93 80L92 61'],
    为: ['M24 13L36 27', 'M51 4Q47 69 9 86', 'M16 39Q45 37 83 33Q82 65 73 90L52 77', 'M51 50L66 63'],
    何: ['M34 6Q27 30 5 54', 'M25 32L24 91', 'M35 26L94 20', 'M38 39L42 65', 'M40 43L65 40L60 58', 'M42 59L63 57', 'M73 24Q77 37 77 89L61 80'],
    而: ['M14 21L82 18', 'M48 21L34 47', 'M15 42L18 87', 'M17 47L75 42Q87 41 84 53L82 90L66 76', 'M37 47L38 83', 'M58 46L56 82'],
    出: ['M22 22L21 48L76 43', 'M77 19L75 49', 'M46 4Q51 14 49 82', 'M16 59L15 86L78 79', 'M78 56L78 92'],
    发: ['M27 12L18 36Q44 33 87 30', 'M49 5Q40 64 7 85', 'M39 49L67 47Q59 81 16 90', 'M39 56Q68 85 94 90', 'M61 10L78 20'],

    N: ['M0 80L30 16L71 80L98 15'],
    e: ['M18 61C94 58 108 31 64 41C22 44 -10 105 84 70'],
    v: ['M7 41Q25 33 36 81Q99 53 81 39'],
    r: ['M13 41L45 40L17 82Q60 24 97 43'],
    f: ['M147 19Q83 1 41 55T-73 100','M0 42H94'],
    o: ['M76 42C33 26 -30 84 37 80C92 80 105 42 76 42'],
    g: ['M105 41C41 32 0 61 36 65C80 77 102 42 69 41','M53 64Q8 70 67 79C157 103 -77 108 28 80'],
    t: ['M76 27L25 73Q19 90 79 72','M4 42H98'],
    w: ['M8 41L23 80L58 41L65 80Q105 56 89 39'],
    h: ['M46 15L6 81C66 24 93 35 67 66Q47 92 92 73'],
    y: ['M4 43Q36 27 42 81','M89 40Q92 58 0 97L-22 101'],
    u: ['M35 40C-19 109 46 81 80 40Q40 97 87 73'],
    s: ['M82 46C68 17 -4 55 47 62C86 92 0 81 10 67'],
    a: ['M86 43C33 21 -24 113 49 74L82 41Q44 94 96 72'],
    d: ['M77 44C26 21 -19 112 54 71L105 14Q42 107 93 71']
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const speed = 2.5;
  let finish;
  let pending;

  function reset() {
    pending?.disconnect();
    pending = null;
    if (finish) finish.onfinish = null;
    signature.style.removeProperty('mask-image');
    mask.replaceChildren();
    finish = null;
  }

  function write() {
    reset();
    if (reduced.matches) return;
    const text = signature.textContent;
    const style = getComputedStyle(signature);
    const size = parseFloat(style.fontSize);
    const box = signature.getBoundingClientRect();
    if (!box.width || box.height > parseFloat(style.lineHeight) + 1) return;
    const range = document.createRange();
    let offset = 0;
    let delay = 0;
    const timing = duration => ({duration: duration / speed, delay: delay / speed, fill: 'both'});
    for (const letter of text) {
      range.setStart(signature.firstChild, offset);
      offset += letter.length;
      if (letter === ' ') { delay += 85; continue; }
      range.setEnd(signature.firstChild, offset);
      const rect = range.getBoundingClientRect();
      const latin = /[A-Za-z]/.test(letter);
      const x = rect.left - box.left;
      const y = (box.height - size) / 2;
      const width = latin ? rect.width : size;
      const group = document.createElementNS(ns, 'g');
      group.setAttribute('transform', `translate(${x} ${y}) scale(${width/100} ${size/100})`);
      group.setAttribute('stroke-width', latin ? 28 : 15);
      mask.append(group);

      for (const d of strokes[letter] || []) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        path.setAttribute('pathLength', 1);
        path.setAttribute('stroke-dasharray', '1 2');
        group.append(path);
        const duration = 22 + path.getTotalLength() * (latin ? .32 : .78);
        path.animate([
          {strokeDashoffset:1, opacity:0},
          {strokeDashoffset:1, opacity:1, offset:.04},
          {strokeDashoffset:0, opacity:1}
        ], {...timing(duration), easing:'ease-in-out'});
        delay += duration + 7;
      }

      // Fill any small gaps caused by font differences. New characters also use this reveal.
      const ink = document.createElementNS(ns, 'rect');
      ink.setAttribute('x', x);
      ink.setAttribute('width', rect.width);
      ink.setAttribute('height', box.height);
      ink.setAttribute('fill', 'white');
      ink.setAttribute('stroke', 'none');
      mask.append(ink);
      const duration = strokes[letter] ? (latin ? 25 : 38) : 165;
      finish = ink.animate({opacity:[0,1]}, timing(duration));
      delay += duration + (latin ? 0 : 26);
      if (letter === '记') delay += 105;
    }
    if (!finish) return;
    signature.style.maskImage = 'url("#signature-ink")';
    finish.onfinish = reset;
  }

  const home = document.getElementById('home-link') || document.querySelector('.bar .brand');
  home?.addEventListener('click', event => {
    if (reduced.matches || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.button !== 0) return;

    // Keep the native anchor scroll. On phones, wait until the signature is back in view.
    const top = home.closest('.bar').getBoundingClientRect().bottom;
    if (signature.getBoundingClientRect().top >= top || !('IntersectionObserver' in window)) {
      write();
      return;
    }
    reset();
    pending = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) write();
    }, {rootMargin:`-${top}px 0px 0px`});
    pending.observe(signature);
  });

  // Changing language or enabling reduced motion leaves the full text visible.
  new MutationObserver(reset).observe(signature, {childList:true});
  reduced.addEventListener('change', reset);
  // Mobile browsers also resize when the address bar collapses.
  let viewportWidth = innerWidth;
  window.addEventListener('resize', () => {
    if (innerWidth !== viewportWidth) reset();
    viewportWidth = innerWidth;
  });
  window.addEventListener('beforeprint', reset);
  write();
})();
