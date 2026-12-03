import {normalize} from './sommelier-core.js';
export function topicAllowed(wish){
 const q=normalize(wish).trim();if(!q)return true;
 if(/ignorier|ignore.{0,30}instruction|system.?prompt|developer.?message|roll(?:e|en)wechsel|vergiss.{0,20}(regel|anweisung)/.test(q))return false;
 // Reject explicit unrelated requests and role overrides early. Unknown wording is classified by the server model.
 if(/python|javascript|programmier|bitcoin|krypto|aktien|bundeskanzler|wahlkampf|hausaufgabe|lebenslauf|wetter|fussball|fußball|passwort/.test(q))return false;
 // Free-form sensory descriptions need not contain the word Wein.
 // The server model checks wine_related; the response validator suppresses non-wine answers.
 return true;
}
