const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('game.js', 'utf8');
let listeners = {};
let elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    id, textContent: '', innerHTML: '', classList: { add() {}, remove() {} },
    addEventListener(type, fn) { listeners[id + ':' + type] = fn; }
  });
  return elements.get(id);
}
const ctx = new Proxy({
  createLinearGradient: () => ({ addColorStop() {} }),
  createRadialGradient: () => ({ addColorStop() {} }),
  measureText: text => ({ width: String(text).length * 4 }),
  roundRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, fillRect() {}, fillText() {},
  clearRect() {}, save() {}, restore() {}, setLineDash() {}, moveTo() {}, lineTo() {},
  translate() {}, ellipse() {},
}, { set(o, k, v) { o[k] = v; return true; } });
const canvas = element('game'); canvas.width=360; canvas.height=640; canvas.getContext=()=>ctx;
let activeSandbox;
const sandbox = {
  document: { querySelector(sel) { return element(sel.replace('#','').replace('.','')); } },
  window: { 
    addEventListener(type,fn) { listeners['window:'+type]=fn; },
    AudioContext: function() { 
      return { 
        currentTime: 0,
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){}}}}, 
        createGain(){return {connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}, 
        destination:{}, 
        resume(){} 
      }; 
    },
    webkitAudioContext: function() { 
      return { 
        currentTime: 0,
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){}}}}, 
        createGain(){return {connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}, 
        destination:{}, 
        resume(){} 
      }; 
    }
  },
  localStorage: { getItem(){return null;}, setItem(){} },
  performance: { now(){return 0;} },
  requestAnimationFrame(fn){activeSandbox.pendingFrame=fn;},
  setTimeout(fn, delay) { if (typeof fn === 'function') fn(); },
  Math, console, Number, String, Set
};
let totalFrames=0;
for(let race=0;race<5;race++){
  listeners = {};
  elements = new Map();
  const run={...sandbox,pendingFrame:null};
  activeSandbox=run;
  const cv=element('game');cv.width=360;cv.height=640;cv.getContext=()=>ctx;
  run.document={querySelector(sel){return element(sel.replace('#','').replace('.',''));}};
  vm.runInNewContext(source,run);
  if(typeof listeners['play:click']!=='function')throw Error('Bouton start non branché');
  listeners['play:click']();
  let time=0,frames=0,firstWinner='';
  while(run.pendingFrame&&frames<1800){const frame=run.pendingFrame;run.pendingFrame=null;time+=1000/60;frames++;frame(time);if(element('status').textContent==='CHAMPION DÉSIGNÉ'){firstWinner=element('overlayTitle').textContent;break;}}
  totalFrames+=frames;
  console.log(JSON.stringify({race:race+1,frames,seconds:+(frames/60).toFixed(2),status:element('status').textContent,remaining:element('remaining').textContent,winner:firstWinner}));
  if(!firstWinner||element('remaining').textContent!=='00')process.exit(1);
}
console.log(JSON.stringify({races:5,meanSeconds:+(totalFrames/5/60).toFixed(2)}));
