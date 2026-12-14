(() => {
  const computer = document.querySelector('#computer');
  const face = computer?.querySelector('.face');
  if (!face) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let pointerX, pointerY, frame, reset;
  const look = () => {
    frame = 0;
    const rect = face.parentElement.getBoundingClientRect();
    const x = pointerX - (rect.left + rect.width / 2);
    const y = pointerY - (rect.top + rect.height / 2);
    const scale = Math.hypot(x, y) + 170;
    face.style.setProperty('--look-x', (x / scale * 22).toFixed(1) + '%');
    face.style.setProperty('--look-y', (y / scale * 19).toFixed(1) + '%');
  };
  const home = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    face.style.removeProperty('--look-x');
    face.style.removeProperty('--look-y');
  };
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) home();
    }).observe(computer);
  }
  window.addEventListener('pointermove', event => {
    if (motion.matches || !inView || event.pointerType === 'touch') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!frame) frame = requestAnimationFrame(look);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave',home);
  motion.addEventListener('change',home);
  computer.addEventListener('click', () => {
    clearTimeout(reset);
    computer.classList.add('smiling');
    reset = setTimeout(() => computer.classList.remove('smiling'), 1350);
  });
})();
