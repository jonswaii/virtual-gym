import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Run with: node --test tests/timer.test.mjs
// The production timer is a browser ESM; remove only its export declarations so
// each test can inject an isolated fake clock and AudioContext without dependencies.
const source = (await readFile(new URL('../js/timer.js', import.meta.url), 'utf8')).replace(/^export\s+/gm, '');
const make = (src)=>{
 let now=0,clapSources=0;
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({type:"",frequency:param(),gain:param(),connect(n){return n},start(){},stop(){}});
 class Audio {
  constructor(){this.state="running";this.currentTime=0;this.sampleRate=1000;this.destination={}}
  createOscillator(){return node()} createGain(){return node()} createBiquadFilter(){return node()}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){const n=node();n.start=()=>clapSources++;return n}
  resume(){return Promise.resolve()}
 }
 const api=new Function("window","performance",src+"\nreturn {createTimer,bindTimerPanel,updateTimerPanel};")({AudioContext:Audio},{now:()=>now});
 const done=[],states=[];const timer=api.createTimer(st=>states.push({...st}),r=>done.push(r));return {api,timer,done,states,claps:()=>clapSources/2,step(ms){now+=ms;timer.tick()},advance(ms){now+=ms}}
};

test('two rounds and rest complete exactly once', () => {
  const e = make(source), t = e.timer;
  t.set({ rounds: 2, work: 10, rest: 5 });
  t.start(); e.step(10000);
  assert.deepEqual([t.st.phase, t.st.left, e.done], ['rest', 5, [1]]);
  e.step(5000); assert.deepEqual([t.st.phase, t.st.round, t.st.left], ['work', 2, 10]);
  e.step(10000); e.step(20000);
  assert.deepEqual([t.st.phase, t.st.running, t.st.left, e.done], ['done', false, 0, [1, 2]]);
});
test('pause includes elapsed time; resume excludes time spent paused', () => {
  const e = make(source), t = e.timer;
  t.set({ rounds: 2, work: 20, rest: 5 }); t.start();
  e.step(2000); e.advance(1000); t.pause();
  assert.deepEqual([t.st.left, t.st.running], [17, false]);
  e.step(100000); assert.equal(t.st.left, 17);
  t.start(); e.step(3000); assert.equal(t.st.left, 14);
});
test('ten second warning is once per round and reset restores warning', () => {
  const e = make(source), t = e.timer;
  t.set({ work: 20 }); t.start(); e.step(10000);
  assert.equal(e.claps(), 1); e.step(100); assert.equal(e.claps(), 1);
  t.reset(); assert.deepEqual([t.st.phase, t.st.left], ['ready', 20]);
  t.start(); e.step(10000); assert.equal(e.claps(), 2);
});
test('zero rest advances immediately; elapsed overshoot is preserved', () => {
  const e = make(source), t = e.timer;
  t.set({ rounds: 3, work: 10, rest: 0 }); t.start(); e.step(12500);
  assert.deepEqual([t.st.phase, t.st.round, t.st.left, e.done], ['work', 2, 7.5, [1]]);
  e.step(17500); assert.deepEqual([t.st.phase, t.st.left, e.done], ['done', 0, [1, 2, 3]]);
});
test('elapsed time crosses multiple background boundaries correctly', () => {
  const e = make(source), t = e.timer;
  t.set({ rounds: 3, work: 10, rest: 5 }); t.start(); e.step(28000);
  assert.deepEqual([t.st.phase, t.st.round, t.st.left, e.done], ['rest', 2, 2, [1, 2]]);
  e.step(12000); assert.deepEqual([t.st.phase, e.done], ['done', [1, 2, 3]]);
});
test('round settings stay inside supported bounds', () => {
  const e = make(source), t = e.timer;
  t.set({ rounds: 0, work: -1, rest: 1000 });
  assert.deepEqual([t.st.rounds, t.st.work, t.st.rest], [1, 10, 300]);
  t.set({ rounds: 1e9, work: NaN, rest: -2 });
  assert.deepEqual([t.st.rounds, t.st.work, t.st.rest], [20, 10, 0]);
});
test('live updates retain same button nodes and one listener each', () => {
  const e = make(source), t = e.timer;
  const node = () => ({
    textContent: '', listeners: [],
    addEventListener(event, fn) { this.listeners.push(fn); },
    click() { this.listeners.forEach(fn => fn()); }
  });
  const nodes = { '.timer-big': node(), '.timer-sub': node(), '#t-go': node(), '#t-reset': node() };
  const root = { querySelector: selector => nodes[selector] };
  const go = nodes['#t-go'], reset = nodes['#t-reset'];
  e.api.bindTimerPanel(root, t);
  go.click(); e.step(1000); e.api.updateTimerPanel(root, t.st);
  assert.equal(nodes['#t-go'], go);
  assert.deepEqual([go.textContent, go.listeners.length, reset.listeners.length], ['Pause', 1, 1]);
  go.click(); assert.equal(t.st.running, false);
  go.click(); assert.equal(t.st.running, true);
  reset.click(); assert.deepEqual([t.st.phase, t.st.left, t.st.running], ['ready', 180, false]);
});
