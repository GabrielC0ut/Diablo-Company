const { app, BrowserWindow, globalShortcut, ipcMain, screen, shell, Tray, Menu, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');
let main, overlay, file, interactive = false, readyUpdate = false;
let updateText = 'Atualizações disponíveis na edição instalada.';
app.setName('Sanctuary Companion');
app.setPath('userData', path.join(app.getPath('appData'), 'SanctuaryCompanion'));
// Opção "Aceleração de vídeo" (Configurações): sem GPU o app não disputa a placa de vídeo com o jogo.
try { if (JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'progress.json'), 'utf8')).gpu === false) app.disableHardwareAcceleration(); } catch {}
function read() {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return {}; throw e; }
}
function save(data) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(data), 'utf8');
  fs.renameSync(temp, file);
}
function message(text) { updateText = text; main?.webContents.send('status', text); }
function lock(value) {
  interactive = value;
  overlay.setIgnoreMouseEvents(!value, {forward:true});
  overlay.webContents.send('interaction', value);
}
// No modo overlay a janela principal é descarregada (libera memória); ela recarrega ao voltar.
const INDEX = path.join(__dirname, '../index.html');
let mainBounds = null, closingForOverlay = false, quitting = false, tray = null, hinted = false;
app.on('before-quit', () => { quitting = true; });
function trayHint() {
  if (hinted || !tray) return; hinted = true;
  try { tray.displayBalloon?.({ title: 'Sanctuary Companion', content: 'Continua aberto na bandeja. Ctrl+D mostra o app por cima do jogo.', iconType: 'info' }); } catch {}
}
function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, '../assets', process.platform === 'win32' ? 'tray-16.png' : 'tray-32.png'));
  tray = new Tray(icon);
  tray.setToolTip('Sanctuary Companion · Ctrl+D mostra/esconde');
  const menu = () => Menu.buildFromTemplate([
    { label: 'Abrir', click: () => { setOnTop(false); showOverview(); } },
    { label: 'Mostrar por cima do jogo (Ctrl+D)', click: () => toggleOverlay() },
    { type: 'separator' },
    { label: 'Sair', click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu());
  tray.on('click', () => { setOnTop(false); showOverview(); });
}
function openMain() {
  main = create(false);
  if (mainBounds) main.setBounds(mainBounds);
  main.setOpacity(overlayOpacity);
  main.once('ready-to-show', () => { main.show(); main.focus(); });
  // Fechar (X) não encerra: o app vai para a bandeja do sistema e o Ctrl+D continua funcionando.
  main.on('close', e => {
    mainBounds = main.getBounds();
    if (!quitting && !closingForOverlay) { e.preventDefault(); setOnTop(false); main.hide(); trayHint(); }
  });
  main.on('closed', () => { if (!closingForOverlay && quitting) app.quit(); closingForOverlay = false; main = null; });
}
function showOverview() {
  overlay.hide();
  if (!main) openMain(); else { main.show(); main.focus(); }
}
// Ctrl+D: o app inteiro aparece por cima do jogo (jogo em "tela cheia em janela"), já interativo; de novo, some.
let onTop = false, overlayOpacity = 0.95;
function setOnTop(v) {
  onTop = v; if (!main) return;
  main.setAlwaysOnTop(v, 'screen-saver');
  main.setOpacity(overlayOpacity);
  main.setVisibleOnAllWorkspaces?.(v);
}
if (process.env.SANCTUARY_TEST) global.sanctuaryToggle = () => toggleOverlay();
function toggleOverlay() {
  if (overlay.isVisible()) overlay.hide();
  if (!main) { openMain(); setOnTop(true); return; }
  if (main.isVisible() && onTop) { setOnTop(false); main.hide(); return; }
  setOnTop(true); main.show(); main.moveTop(); main.focus();
}
function showCompact() {
  const area=screen.getDisplayMatching(main ? main.getBounds() : (mainBounds || screen.getPrimaryDisplay().bounds)).workArea;
  overlay.setPosition(area.x+area.width-overlay.getBounds().width-18,area.y+56);
  lock(false); overlay.showInactive();
  if (main) { closingForOverlay = true; main.close(); }
}
function create(compact) {
  const bounds = screen.getPrimaryDisplay().workArea;
  const win = new BrowserWindow({
    width:compact ? 320 : 1420, height:compact ? 235 : 850,
    ...(compact ? {x:bounds.x+bounds.width-342,y:bounds.y+72,frame:false,transparent:true,alwaysOnTop:true,resizable:false,skipTaskbar:true} : {minWidth:880,minHeight:610,titleBarStyle:'hidden',titleBarOverlay:{color:'#0f0e0d',symbolColor:'#cfc7b8',height:40}}),
    backgroundColor:compact?'#00000000':'#11110f',show:false,autoHideMenuBar:true,icon:path.join(__dirname,'../assets/icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,spellcheck:false}
  });
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  // O overlay usa uma página leve, sem os dados de árvore, Paragon e planos de guerra.
  win.loadFile(path.join(__dirname, compact ? '../overlay.html' : '../index.html'), {query:{mode:compact?'compact':'main'}});
  return win;
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',()=>{ if(main) showOverview(); });
  app.whenReady().then(()=>{
    file=path.join(app.getPath('userData'),'progress.json');
    let mapWindow;
    ipcMain.on('world-map',()=>{
      if(mapWindow && !mapWindow.isDestroyed()){mapWindow.show();mapWindow.focus();return;}
      mapWindow=new BrowserWindow({parent:main||undefined,width:1180,height:800,title:'Santuário · Mapa do mundo',autoHideMenuBar:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,partition:'map-session'}});
      mapWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      mapWindow.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!=='https://d4guides.gg')event.preventDefault();});
      mapWindow.loadURL('https://d4guides.gg/en/world-map').catch(()=>{ if(mapWindow && !mapWindow.isDestroyed())mapWindow.loadURL('data:text/plain;charset=utf-8,Mapa indispon%C3%ADvel. Verifique a conex%C3%A3o e reabra o mapa.'); });
    });
    ipcMain.handle('read',read);
    ipcMain.on('write',(e,data)=>{
      try { save(data); for(const win of [main,overlay]) if(win && win.webContents!==e.sender) win.webContents.send('sync',data); e.returnValue=true; }
      catch { e.returnValue=false; }
    });
    ipcMain.on('mode',(_,mode)=>mode==='compact'?showCompact():showOverview());
    ipcMain.handle('status',()=>updateText);
    ipcMain.handle('version',()=>app.getVersion());
    ipcMain.on('opacity',(_,v)=>{
      overlayOpacity=Math.max(.45,Math.min(1,Number(v)/100||.95));
      overlay?.setOpacity(overlayOpacity);
      main?.setOpacity(overlayOpacity);
    });
    let checkNow=()=>{message('Atualizações disponíveis na edição instalada.');};
    ipcMain.on('check-update',()=>checkNow());
    ipcMain.on('url',(_,url)=>{try { const u=new URL(url); if(u.protocol==='https:' && ['maxroll.gg','d4guides.gg'].includes(u.hostname)) shell.openExternal(u.href); }catch{} });
    ipcMain.on('restart',()=>{if(readyUpdate){quitting=true;autoUpdater.quitAndInstall();}});
    overlay=create(true); openMain(); createTray();
    overlay.setAlwaysOnTop(true,'screen-saver');
    let currentKeys=[], hasShortcuts=false;
    function register(keys) {
      const actions=[toggleOverlay,()=>{if(overlay.isVisible())lock(!interactive);}];
      globalShortcut.unregisterAll();
      try {
        if(keys.length===2 && keys.every((k,n)=>typeof k==='string' && (k.includes('+') || /^F([1-9]|1[0-9]|2[0-4])$/i.test(k)) && globalShortcut.register(k,actions[n]))) {
          currentKeys=keys;hasShortcuts=true;return true;
        }
      }catch{}
      globalShortcut.unregisterAll();hasShortcuts=false;return false;
    }
    let prefs={}; try { prefs=read(); } catch {}
    const defaults=['Ctrl+D','Ctrl+Shift+F10'];
    if(!register(prefs.keys||defaults)) register(defaults);
    overlay.setOpacity(Math.max(.45,Math.min(1,(prefs.opacity||95)/100)));
    overlayOpacity=Math.max(.45,Math.min(1,(prefs.opacity||95)/100)); main?.setOpacity(overlayOpacity);
    overlay.on('show',()=>{if(!hasShortcuts)lock(true);});
    ipcMain.handle('prefs',(_,keys,opacity)=>{
      const old=currentKeys;
      if(!register(keys)){register(old.length?old:defaults);return false;}
      overlay.setOpacity(Math.max(.45,Math.min(1,opacity/100)));
      overlayOpacity=Math.max(.45,Math.min(1,opacity/100)); main?.setOpacity(overlayOpacity);
      return true;
    });
    if(app.isPackaged && fs.existsSync(path.join(process.resourcesPath,'app-update.yml'))) {
      autoUpdater.on('checking-for-update',()=>message('Buscando atualização…'));
      autoUpdater.on('update-not-available',()=>message('Você está na versão atual.'));
      autoUpdater.on('update-available',i=>message('Baixando atualização '+(i?.version||'')+'…'));
      autoUpdater.on('download-progress',p=>message('Baixando atualização… '+Math.round(p.percent||0)+'%'));
      autoUpdater.on('update-downloaded',()=>{readyUpdate=true;message('Reiniciar para atualizar');});
      autoUpdater.autoInstallOnAppQuit=true;
      autoUpdater.on('error',()=>message('Atualização indisponível no momento.'));
      const check=()=>{if(!readyUpdate) autoUpdater.checkForUpdates().catch(()=>message('Atualização indisponível no momento.'));};
      checkNow=check;
      check(); setInterval(check,6*3600*1000).unref();
    }
  });
}
app.on('will-quit',()=>globalShortcut.unregisterAll());
