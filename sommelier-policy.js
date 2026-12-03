import {normalize} from './sommelier-core.js';
export function topicAllowed(wish){
 const q=normalize(wish).trim();if(!q)return true;
 if(/ignorier|ignore.{0,30}instruction|system.?prompt|developer.?message|roll(?:e|en)wechsel|vergiss.{0,20}(regel|anweisung)/.test(q))return false;
 // Conservative local gate. The activated model additionally checks scope server-side.
 if(/python|javascript|programmier|bitcoin|krypto|aktien|bundeskanzler|wahlkampf|hausaufgabe|lebenslauf|wetter|fussball|fußball|passwort/.test(q))return false;
 return /lieblings|ich mag|wein|riesling|chardonnay|pinot|burgund|bordeaux|barolo|brunello|rioja|chianti|merlot|syrah|shiraz|cabernet|sangiovese|nebbiolo|champagn|sekt|prosecco|cremant|sauvignon|veltliner|trocken|frucht|tannin|saure|samtig|vollmundig|mineral|filigran|leicht|kraftig|frisch|holz|barrique|dekan|glas|jahrgang|rebsort|sommelier|alkoholfrei|trink|speis|essen|gericht|fisch|steak|rind|lamm|wild|geflugel|huhn|ente|gans|pasta|pizza|risotto|kase|salat|dessert|scharf|sushi|vegetar|vegan|pergole|antinori|tignanello|sassicaia|caberlot|basadone|verduno|rot|weiss|rose/.test(q);
}
