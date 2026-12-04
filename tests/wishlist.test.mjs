import test from 'node:test';
import assert from 'node:assert/strict';
import {WishlistStore,WISHLIST_KEY,WISHLIST_LIMIT,decodeWishlist} from '../wishlist-store.mjs';
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
test('exact vintage and bottle size IDs survive reload; a second tap removes only that article',()=>{
 const disk=memory(),first=new WishlistStore(disk);
 first.toggle('CH801-1-NV');first.toggle('CH801-2-NV');first.toggle('RI123-1-20');first.toggle('RI123-1-21');
 const reload=new WishlistStore(disk);assert.deepEqual(reload.read(),['CH801-1-NV','CH801-2-NV','RI123-1-20','RI123-1-21']);
 reload.toggle('CH801-2-NV');assert.deepEqual(new WishlistStore(disk).read(),['CH801-1-NV','RI123-1-20','RI123-1-21']);
 assert.deepEqual(Object.keys(JSON.parse(disk.getItem(WISHLIST_KEY))),['version','wineIds']);
});
test('separate browser storage never shares selections',()=>{
 const a=new WishlistStore(memory()),b=new WishlistStore(memory());a.toggle('CH801-1-NV');assert.deepEqual(b.read(),[]);
});
test('two tabs merge current persisted selections and follow explicit removal',()=>{
 const disk=memory(),a=new WishlistStore(disk),b=new WishlistStore(disk);
 a.toggle('A');b.toggle('B');assert.deepEqual(a.refresh(),['A','B']);a.toggle('A');assert.deepEqual(b.refresh(),['B']);
 disk.removeItem(WISHLIST_KEY);assert.deepEqual(b.refresh(),[]);
});
test('broken or hostile saved values are bounded and contain only valid article IDs',()=>{
 for(const raw of ['bad','null','{}','{"version":2,"wineIds":["A"]}'])assert.deepEqual(decodeWishlist(raw),[]);
 assert.deepEqual(decodeWishlist(JSON.stringify({version:1,wineIds:['A','A',null,{},'https://bad.test','<img>', 'RÖ501-1-21']})),['A','RÖ501-1-21']);
 const disk=memory(),s=new WishlistStore(disk);for(let i=0;i<WISHLIST_LIMIT;i++)s.toggle('W'+i);
 assert.equal(s.toggle('too-many').limit,true);assert.equal(s.read().length,100);
 s.toggle('W0');assert.equal(s.toggle('replacement').added,true);
});
test('blocked storage keeps a truthful in-page fallback without throwing or storing emails',()=>{
 const broken={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 const s=new WishlistStore(broken);assert.equal(s.toggle('A').persisted,false);assert.deepEqual(s.read(),['A']);s.toggle('B');assert.deepEqual(s.read(),['A','B']);
 const full=new WishlistStore({getItem(){return null;},setItem(){throw Error('quota');}});full.toggle('A');full.toggle('B');assert.deepEqual(full.read(),['A','B']);assert.equal(full.persisted,false);
});
