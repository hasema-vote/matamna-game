const fs=require('fs'), vm=require('vm');
const file=process.argv[2];
const src=fs.readFileSync(file,'utf8');
const Net={players:{local:{x:0,z:0,yaw:0,name:'me'}},snapshot:()=>({v:1,mode:'play',players:{}}),localCode:()=>'1'};
let lostAt=0;
const ctx={console,setInterval,clearInterval,setTimeout,clearTimeout,JSON,Math,Date,Promise,String,Number,Object,Array,btoa,
 fetch:()=>Promise.reject(new Error('host gone')),
 window:{MATAMNA_NET:Net,Capacitor:{Plugins:{HttpServer:{addListener:()=>Promise.resolve(),start:()=>Promise.resolve({urls:[]}),respond:()=>Promise.resolve(),stop:()=>Promise.resolve()}}}},
 document:{readyState:'complete',addEventListener:()=>{}},location:{search:''}};
ctx.window.window=ctx.window; vm.createContext(ctx); vm.runInContext(src,ctx);
const t0=Date.now();
Net.onLost=()=>{ lostAt=Date.now(); console.log('  onLost after', ((Date.now()-t0)/1000).toFixed(1)+'s'); };
Net.clientPoll('10.0.0.2','me');
setTimeout(()=>{ console.log('  result:', lostAt? 'lost detected':'NOT detected after 22s'); process.exit(0); },22000);
