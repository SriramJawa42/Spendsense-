// Per-profile chat history. No actions are re-enabled after restoration.
const key=id=>"finexpenser:advisor-chat:"+id;
export function readChat(id){try{localStorage.removeItem("finexpenser:advisor-config:"+id);const a=JSON.parse(localStorage.getItem(key(id))||"[]");return Array.isArray(a)?a.slice(-100).map(m=>m.action&&!m.done?{...m,done:"Expired · ask again"}:m):[];}catch{return [];}}
export function writeChat(id,list){try{localStorage.setItem(key(id),JSON.stringify(list.slice(-100)));}catch{/* device storage full */}}
export function clearStoredChat(id){try{localStorage.removeItem(key(id));}catch{}}
