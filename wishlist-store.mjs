// WINEFUNDAY_WISHLIST_V1 — only article IDs, stored in this browser.
export const WISHLIST_KEY='winefunday.wishlist.v1';
export const WISHLIST_LIMIT=100;
export const validWineId=id=>typeof id==='string'&&/^[\p{L}\p{N}._-]{1,60}$/u.test(id);
export function decodeWishlist(raw){
 try{const data=JSON.parse(raw);return data?.version===1&&Array.isArray(data.wineIds)?[...new Set(data.wineIds.filter(validWineId))].slice(0,WISHLIST_LIMIT):[];}catch{return [];}
}
export class WishlistStore{
 constructor(storage){this.storage=storage;this.ids=[];this.persisted=!!storage;this.refresh();}
 refresh(){if(this.storage)try{this.ids=decodeWishlist(this.storage.getItem(WISHLIST_KEY));}catch{this.storage=null;this.persisted=false;}return [...this.ids];}
 read(){return [...this.ids];}
 toggle(id){
  if(!validWineId(id))throw Error('invalid');
  this.refresh();const exists=this.ids.includes(id);
  if(!exists&&this.ids.length>=WISHLIST_LIMIT)return {ids:this.read(),persisted:this.persisted,limit:true};
  this.ids=exists?this.ids.filter(x=>x!==id):[...this.ids,id];
  if(this.storage)try{this.storage.setItem(WISHLIST_KEY,JSON.stringify({version:1,wineIds:this.ids}));}catch{this.storage=null;this.persisted=false;}
  return {ids:this.read(),persisted:this.persisted,added:!exists,limit:false};
 }
}
