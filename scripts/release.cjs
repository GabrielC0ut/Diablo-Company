// Compila o instalador NSIS. O atualizador busca em releases/latest/download do repositório do GitHub Actions.
const {build,Platform,Arch}=require('electron-builder');
const repo=process.env.GITHUB_REPOSITORY;
if(!repo)throw Error('GITHUB_REPOSITORY ausente: rode pelo GitHub Actions.');
build({targets:Platform.WINDOWS.createTarget(['nsis'],Arch.x64),publish:'never',
  config:{publish:[{provider:'generic',url:'https://github.com/'+repo+'/releases/latest/download'}]}})
  .catch(e=>{console.error(e);process.exitCode=1;});
