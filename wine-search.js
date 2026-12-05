/* WINEFUNDAY_WINE_SEARCH_V1 — shared search and country labels; source records stay unchanged. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WinefundayWineSearch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
  const fold = value => clean(value).toLocaleLowerCase('de').normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/gu, 'ss').replace(/œ/gu, 'oe').replace(/æ/gu, 'ae');
  const words = value => fold(value).match(/[\p{L}\p{N}]+/gu) || [];
  const asciiUmlauts = value => String(value ?? '').replace(/ä/giu, 'ae').replace(/ö/giu, 'oe').replace(/ü/giu, 'ue');
  const countryNames = [
    ['🇦🇹 Österreich', ['osterreich', 'oesterreich', 'austria', 'at']],
    ['🇩🇪 Deutschland', ['deutschland', 'germany', 'de']],
    ['🇪🇸 Spanien', ['spanien', 'spain', 'espana', 'es']],
    ['🇫🇷 Frankreich', ['frankreich', 'france', 'fr']],
    ['🇮🇹 Italien', ['italien', 'italia', 'italy', 'it']],
    ['🇺🇸 USA', ['usa', 'us', 'u s a', 'vereinigte staaten', 'united states', 'united states of america']]
  ];
  const countries = new Map(countryNames.flatMap(([label, aliases]) => aliases.map(alias => [alias, label])));
  function countryLabel(value) {
    const original = clean(value);
    const key = words(original.replace(/[\u{1F1E6}-\u{1F1FF}\uFE0F]/gu, '')).join(' ');
    return countries.get(key) || original;
  }
  // Gaia is a common spelling of the producer Gaja and also occurs in Gaia & Rey.
  // This is a search alias only; names, vintages and article identities are never rewritten.
  const aliases = new Map([['gaia', ['gaja']], ['gaja', ['gaia']]]);
  const documents = new WeakMap();
  function documentFor(wine) {
    if (documents.has(wine)) return documents.get(wine);
    const values = ['name', 'officialName', 'producer', 'id', 'year', 'grapes', 'region', 'town', 'category'].map(key => wine[key]);
    values.push(countryLabel(wine.country));
    const tokens = [...new Set(values.flatMap(value => [...words(value), ...words(asciiUmlauts(value))]))];
    const compact = values.map(value => words(value).join('')).filter(Boolean);
    const doc = {tokens, compact, id: fold(wine.id)};
    documents.set(wine, doc);
    return doc;
  }
  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    if (a.length === b.length) {
      const differences = [];
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) differences.push(i);
      if (differences.length <= 1) return true;
      return differences.length === 2 && differences[1] === differences[0] + 1 &&
        a[differences[0]] === b[differences[1]] && a[differences[1]] === b[differences[0]];
    }
    const shorter = a.length < b.length ? a : b, longer = a.length < b.length ? b : a;
    let i = 0, j = 0, skipped = false;
    while (i < shorter.length && j < longer.length) {
      if (shorter[i] === longer[j]) {i++; j++;}
      else if (skipped) return false;
      else {skipped = true; j++;}
    }
    return true;
  }
  let previousQuery = null, previousInfo;
  function queryInfo(query) {
    const raw = clean(query);
    if (raw === previousQuery) return previousInfo;
    previousQuery = raw;
    previousInfo = {
      terms: words(raw),
      // A complete article number always addresses exactly that article.
      article: /^[\p{L}]{1,4}\d{2,4}-\d+-[\d\p{L}]{2,4}$/iu.test(raw) ? fold(raw) : null
    };
    return previousInfo;
  }
  function score(wine, query) {
    const info = queryInfo(query);
    if (!info.terms.length) return 0;
    const doc = documentFor(wine);
    if (info.article) return info.article === doc.id ? 0 : Infinity;
    let total = 0;
    for (const term of info.terms) {
      if (doc.tokens.includes(term)) continue;
      if (doc.tokens.some(token => token.includes(term)) || doc.compact.some(value => value.includes(term))) {total += 1; continue;}
      if ((aliases.get(term) || []).some(alias => doc.tokens.includes(alias))) {total += 2; continue;}
      // One typo, missing letter or adjacent transposition in a full word.
      // Short words, numbers, years and article fragments stay exact.
      if (/^[\p{L}]{5,40}$/u.test(term) && doc.tokens.some(token =>
        /^[\p{L}]{4,40}$/u.test(token) && oneEdit(term, token))) {total += 3; continue;}
      return Infinity;
    }
    return total;
  }
  const matches = (wine, query) => Number.isFinite(score(wine, query));
  return {countryLabel, score, matches};
});
