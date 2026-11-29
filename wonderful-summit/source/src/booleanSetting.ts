export type StorageAccess=Pick<Storage,'getItem'|'setItem'>;

export function createBooleanSetting(key:string,defaultValue:boolean,storage?:StorageAccess){
 let enabled=defaultValue;
 try{
  const saved=storage?.getItem(key);
  if(saved==='true'||saved==='false')enabled=saved==='true';
 }catch{}
 const listeners=new Set<()=>void>();
 return {
  getSnapshot:()=>enabled,
  subscribe:(listener:()=>void)=>{
   listeners.add(listener);
   return ()=>{listeners.delete(listener);};
  },
  setEnabled:(next:boolean)=>{
   if(next===enabled)return;
   enabled=next;
   try{storage?.setItem(key,String(next));}catch{}
   listeners.forEach(listener=>listener());
  },
 };
}

export function getLocalStorage(){
 try{return globalThis.localStorage;}catch{return undefined;}
}
