const {build,Platform,Arch}=require('electron-builder');
const {version}=require('../package.json');
const [owner,repo]=(process.env.GITHUB_REPOSITORY||'').split('/');
if(!owner||!repo||process.env.GITHUB_REF_NAME!=='v'+version)throw Error('A tag deve corresponder à versão em package.json.');
build({targets:Platform.WINDOWS.createTarget(['nsis'],Arch.x64),publish:'never',config:{publish:[{provider:'github',owner,repo}]}}).catch(e=>{console.error(e);process.exitCode=1;});
