const {contextBridge,ipcRenderer:i}=require('electron');
contextBridge.exposeInMainWorld('desktop',{
 worldMap:()=>i.send('world-map'),
 prefs:(keys,opacity)=>i.invoke('prefs',keys,opacity),
 read:()=>i.invoke('read'),write:d=>i.sendSync('write',d),mode:m=>i.send('mode',m),
 url:u=>i.send('url',u),checkUpdate:()=>i.send('check-update'),opacity:v=>i.send('opacity',v),version:()=>i.invoke('version'),status:()=>i.invoke('status'),restart:()=>i.send('restart'),
 sync:f=>i.on('sync',(_,v)=>f(v)),interaction:f=>i.on('interaction',(_,v)=>f(v)),
 onStatus:f=>i.on('status',(_,v)=>f(v))
});
