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
  const documents = new WeakMap();
  function documentFor(wine) {
    if (documents.has(wine)) return documents.get(wine);
    const values = ['name', 'officialName', 'official_name', 'producer', 'id', 'year', 'grapes', 'region', 'town', 'category'].map(key => wine[key]);
    values.push(countryLabel(wine.country));
    const tokens = [...new Set(values.flatMap(value => [...words(value), ...words(asciiUmlauts(value))]))];
    const compact = values.map(value => words(value).join('')).filter(Boolean);
    const doc = {tokens, compact, id: fold(wine.id)};
    documents.set(wine, doc);
    return doc;
  }
  // Bounded Damerau-Levenshtein distance: insertion, deletion, substitution
  // and an adjacent transposition. The same rules apply to every wine.
  function editDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let previousPrevious, previous = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const current = [i];
      for (let j = 1; j <= b.length; j++) {
        current[j] = Math.min(previous[j] + 1, current[j - 1] + 1,
          previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          current[j] = Math.min(current[j], previousPrevious[j - 2] + 1);
      }
      previousPrevious = previous;
      previous = current;
    }
    return previous[b.length];
  }
  let previousQuery = null, previousInfo;
  function queryInfo(query) {
    const raw = clean(query);
    if (raw === previousQuery) return previousInfo;
    previousQuery = raw;
    previousInfo = {
      terms: words(raw),
      results: new WeakMap(),
      // A complete article number always addresses exactly that article.
      article: /^[\p{L}]{1,4}\d{2,4}-\d+-[\d\p{L}]{2,4}$/iu.test(raw) ? fold(raw) : null
    };
    return previousInfo;
  }
  function matchInfo(wine, query) {
    const info = queryInfo(query);
    if (info.results.has(wine)) return info.results.get(wine);
    const doc = documentFor(wine);
    let total = 0, edits = 0;
    if (info.article) total = info.article === doc.id ? 0 : Infinity;
    else for (const term of info.terms) {
      if (doc.tokens.includes(term)) continue;
      if (doc.tokens.some(token => token.includes(term)) || doc.compact.some(value => value.includes(term))) {total += 1; continue;}
      // Short names accept one edit; longer words (8+ letters) accept two.
      // Never approximate numbers, vintages or article identifiers.
      const limit = term.length >= 8 ? 2 : 1;
      let distance = limit + 1;
      if (/^[\p{L}]{3,40}$/u.test(term)) {
        for (const token of [...doc.tokens, ...doc.compact]) {
          if (!/^[\p{L}]{3,40}$/u.test(token) || Math.abs(term.length - token.length) > limit) continue;
          distance = Math.min(distance, editDistance(term, token, limit));
          if (distance === 1) break;
        }
      }
      if (distance > limit) {total = Infinity; break;}
      edits += distance;
      total += distance * 100;
    }
    const result = Object.freeze({score: total, approximate: Number.isFinite(total) && edits > 0});
    info.results.set(wine, result);
    return result;
  }
  const score = (wine, query) => matchInfo(wine, query).score;
  const matches = (wine, query) => Number.isFinite(score(wine, query));
  function suggestions(wines, query, limit = 8) {
    const ranked = wines.map(wine => ({wine, ...matchInfo(wine, query)}))
      .filter(item => Number.isFinite(item.score)).sort((a, b) => a.score - b.score);
    const seen = new Set(), result = [];
    for (const item of ranked) {
      const key = [item.wine.name, item.wine.producer, item.wine.year].map(fold).join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(item);
      if (result.length >= limit) break;
    }
    return result;
  }
  return {countryLabel, score, matches, matchInfo, suggestions};
});
