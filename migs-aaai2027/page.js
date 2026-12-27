(() => {
  const menu = document.querySelector('.menu-btn');
  const nav = document.querySelector('nav');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));

  function showMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
  }

  menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });

  let active = -1;
  function highlightSection() {
    const boundary = nav.closest('header').offsetHeight + 60;
    let current = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= boundary) current = index;
    });
    if (current === active) return;
    if (active >= 0) links[active].removeAttribute('aria-current');
    if (current >= 0) links[current].setAttribute('aria-current', 'location');
    active = current;
  }
  window.addEventListener('scroll', highlightSection, { passive: true });
  window.addEventListener('resize', highlightSection);
  highlightSection();

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const results = document.getElementById('results');
  const resultPanel = tab => document.getElementById(tab.getAttribute('aria-controls'));
  function showResult(tab) {
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      resultPanel(item).hidden = !selected;
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      showResult(tab);
      history.replaceState(null, '', tab.id === 'corruption-tab' ? '#image-corruption' : '#results');
    });
    tab.addEventListener('keydown', event => {
      const index = tabs.indexOf(tab);
      const target = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      tabs[target].focus();
      tabs[target].click();
    });
  }
  // Reveal the correct experiment before following a link into a hidden panel.
  const viewerLinks = new Map(tabs.map(tab => ['#' + resultPanel(tab).querySelector('.viewer').id, tab]));
  for (const [hash, tab] of viewerLinks) {
    for (const link of document.querySelectorAll('a[href="' + hash + '"]')) {
      link.addEventListener('click', () => showResult(tab));
    }
  }
  function followResultLink() {
    const hash = location.hash;
    if (hash === '#image-corruption') {
      showResult(tabs[1]);
      results.scrollIntoView({ behavior: 'instant' });
    } else if (viewerLinks.has(hash)) {
      const tab = viewerLinks.get(hash);
      const wasHidden = resultPanel(tab).hidden;
      showResult(tab);
      if (wasHidden) resultPanel(tab).querySelector('.viewer').scrollIntoView({ behavior: 'instant' });
    }
  }
  window.addEventListener('hashchange', followResultLink);
  followResultLink();

  for (const button of document.querySelectorAll('[data-open]')) {
    button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal());
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  }

  const copy = document.getElementById('copy-bib');
  const bibtex = document.getElementById('bibtex');
  const copyLabel = copy.querySelector('span');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(bibtex.textContent);
      copyLabel.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(bibtex);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      copyLabel.textContent = 'Text selected · use Copy';
    }
  });
  document.getElementById('citation').addEventListener('close', () => {
    copyLabel.textContent = 'Copy BibTeX';
  });

  const figureNames = {
    'motivation-image': 'Challenges in multi-sequence MRI registration',
    architecture: 'MIGS architecture',
    training: 'Self-supervised training',
    comparison: 'Resolution mismatch on IXI',
    artifacts: 'Image corruption on IXI'
  };
  const lightbox = document.getElementById('lightbox');
  const pane = lightbox.querySelector('.image-window');
  const photo = pane.querySelector('img');
  const magnify = document.getElementById('magnify');

  function toggleZoom() {
    const large = pane.classList.toggle('zoomed');
    magnify.querySelector('span').textContent = large ? 'Fit image' : 'Zoom in';
    pane.scrollTop = (pane.scrollHeight - pane.clientHeight) / 2;
    pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
  }
  for (const control of document.querySelectorAll('[data-figure]')) {
    control.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const id = control.dataset.figure;
      const source = document.getElementById(id);
      photo.src = source.src;
      photo.alt = source.alt;
      lightbox.querySelector('h2').textContent = figureNames[id];
      pane.classList.remove('zoomed');
      magnify.querySelector('span').textContent = 'Zoom in';
      lightbox.showModal();
    });
  }
  magnify.addEventListener('click', toggleZoom);
  photo.addEventListener('click', toggleZoom);
})();
