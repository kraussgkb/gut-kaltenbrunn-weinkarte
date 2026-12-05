/* WINEFUNDAY_CATALOG_UX_V1 — article data and original images are never rewritten. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WinefundayCatalogUX = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const text = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
  const normalized = value => text(value).normalize('NFC').toLocaleLowerCase('de');
  function volume(size) {
    const m = text(size).match(/^(?:Fl\.\s*)?(\d+(?:[.,]\d+)?)\s*(ml|l)$/iu);
    return m ? Math.round(Number(m[1].replace(',', '.')) * (m[2].toLowerCase() === 'ml' ? 1 : 1000)) : null;
  }
  function identity(wine) {
    if (!text(wine.name) || !text(wine.producer) || !text(wine.year) || !volume(wine.size)) return 'article:' + wine.id;
    return JSON.stringify(['name', 'producer', 'year', 'category', 'country', 'region', 'grapes'].map(k => normalized(wine[k])));
  }
  function groupWines(rows) {
    const candidates = new Map();
    for (const wine of rows) {
      const key = identity(wine);
      if (!candidates.has(key)) candidates.set(key, []);
      candidates.get(key).push(wine);
    }
    const result = [];
    for (const [key, variants] of candidates) {
      const sizes = variants.map(w => volume(w.size));
      // Ambiguous same-size articles must all remain visible.
      if (variants.length > 1 && sizes.every(Boolean) && new Set(sizes).size === variants.length) {
        result.push({key, variants: [...variants].sort((a, b) => volume(a.size) - volume(b.size))});
      } else {
        for (const wine of variants) result.push({key: 'article:' + wine.id, variants: [wine]});
      }
    }
    return result;
  }
  function selectedWine(group, articleId) {
    return group.variants.find(w => w.id === articleId) ||
      group.variants.find(w => volume(w.size) === 750) || group.variants[0];
  }
  function shortText(value, limit = 110) {
    const source = text(value);
    if (source.length <= limit) return source;
    const prefix = source.slice(0, limit + 1);
    const boundary = prefix.lastIndexOf(' ');
    return source.slice(0, boundary > 0 ? boundary : limit).replace(/[ ,;:–-]+$/u, '') + '…';
  }
  function tastePreview(wine) {
    if (text(wine.taste)) return shortText(wine.taste);
    const lines = String(wine.sensory ?? '').split(/\n+/u);
    const palate = lines.find(line => /^\s*Gaumen\s*:/iu.test(line));
    return palate ? shortText(palate.replace(/^\s*Gaumen\s*:\s*/iu, '')) : '';
  }
  function sensoryParts(value) {
    return String(value ?? '').split(/\n+/u).map(line => line.trim()).filter(Boolean).map(line => {
      const m = line.match(/^(Auge|Nase|Gaumen|Finale)\s*:\s*(.+)$/iu);
      return m ? {label: m[1], value: m[2]} : {label: '', value: line};
    });
  }
  function storyParts(value) {
    const source = text(value);
    if (source.length <= 320) return {preview: source, rest: ''};
    let boundary = 0;
    if (typeof Intl.Segmenter === 'function') {
      const sentences = [...new Intl.Segmenter('de', {granularity: 'sentence'}).segment(source)];
      if (sentences.length > 2) boundary = sentences[1].index + sentences[1].segment.length;
    }
    if (!boundary || boundary > 420) boundary = source.lastIndexOf(' ', 320);
    if (boundary < 1) boundary = 320;
    return {preview: source.slice(0, boundary).trim(), rest: source.slice(boundary).trim()};
  }
  // WINEFUNDAY_QUICK_NAV_V1 — stable shortcuts; card text must not hide navigation.
  function installToTop(button, searchButton) {
    let scheduled = false;
    function setVisible(control, visible) {
      if (!control) return;
      control.classList.toggle('visible', visible);
      control.disabled = !visible;
      control.setAttribute('aria-hidden', String(!visible));
    }
    function update() {
      scheduled = false;
      const visible = window.scrollY > 360 && !document.querySelector('dialog[open]');
      setVisible(button, visible);
      setVisible(searchButton, visible && !!document.getElementById('q'));
    }
    const schedule = () => {if (!scheduled) {scheduled = true; requestAnimationFrame(update);}};
    addEventListener('scroll', schedule, {passive: true});
    addEventListener('resize', schedule, {passive: true});
    addEventListener('pageshow', schedule);
    document.addEventListener('change', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    button.onclick = () => scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    if (searchButton) searchButton.onclick = () => {
      const input = document.getElementById('q');
      if (!input) return;
      // Focus within the original tap so mobile browsers can open the keyboard.
      input.scrollIntoView({block: 'center', behavior: 'instant'});
      input.focus({preventScroll: true});
    };
    schedule();
  }
  return {volume, identity, groupWines, selectedWine, shortText, tastePreview, sensoryParts, storyParts, installToTop};
});
