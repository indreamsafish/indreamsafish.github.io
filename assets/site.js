(() => {
  const get = id => document.getElementById(id);
  const root = document.documentElement;
  const lang = get('language');
  const theme = get('theme');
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
    document.title = en ? 'Long Wang · Personal Homepage' : 'Long Wang · 个人主页';
    lang.setAttribute('aria-pressed', String(en));
    get('chinese').setAttribute('aria-pressed', String(!en));
    copy.title = copy.getAttribute('aria-label');
    document.querySelector('.school').href = en ? 'https://en.uestc.edu.cn/' : 'https://www.uestc.edu.cn/';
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
    document.querySelector('meta[name="theme-color"]').content = dark ? '#141720' : '#faf9f6';
  }
  setTheme(root.dataset.theme === 'dark');
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    save('theme', root.dataset.theme);
  });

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
