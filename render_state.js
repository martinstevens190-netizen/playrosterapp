const fs = require('fs');
const vm = require('vm');
function makeEl(id='') { return { id, innerHTML:'', hidden:false, style:{}, dataset:{}, value:'', files:[], addEventListener(){}, removeEventListener(){}, querySelector(){return null;}, querySelectorAll(){return [];}, focus(){}, click(){}, setAttribute(){}, removeAttribute(){}, showPicker(){}, closest(){return null;}, get textContent(){return '';}, set textContent(v){} }; }
function render(search,width){
  const app = makeEl('app');
  const fileInput = makeEl('client-import-input');
  const doc = {
    title:'EarthRoster',
    documentElement:{style:{}},
    body:{style:{}},
    getElementById(id){ if(id==='app') return app; if(id==='client-import-input') return fileInput; return makeEl(id); },
    querySelector(){ return null; },
    querySelectorAll(){ return []; },
    addEventListener(){},
    removeEventListener(){},
    createElement(){ return makeEl(); }
  };
  const storage = { getItem(){return null;}, setItem(){}, removeItem(){}, clear(){} };
  const sandbox = {
    console,
    URLSearchParams,
    Intl,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    structuredClone: global.structuredClone,
    document: doc,
    location: { search, pathname:'/index.html' },
    history: { replaceState(){} },
    navigator: {},
    localStorage: storage,
    caches: undefined,
    setTimeout(fn){ return 0; }, clearTimeout(){}, setInterval(){ return 0; }, clearInterval(){}, requestAnimationFrame(fn){ return 0; }, cancelAnimationFrame(){},
    addEventListener(){}, removeEventListener(){},
    matchMedia(q){ return { matches: width <= 1023 && /max-width:\s*1023px/.test(q), media:q, addEventListener(){}, removeEventListener(){} }; },
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('app.js','utf8'), sandbox, {timeout: 10000});
  return app.innerHTML;
}
const search = process.argv[2] || '';
const width = parseInt(process.argv[3] || '1440', 10);
process.stdout.write(render(search, width));
