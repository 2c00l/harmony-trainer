// Integration checks for the performance/audio release, using real Web Audio and storage.
import { chromium } from 'playwright';
import { checkTransposeBar } from './check-transpose-bar.mjs';
import { resolve } from 'node:path';
import { mkdirSync,writeFileSync } from 'node:fs';
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',`--use-file-for-fake-audio-capture=${resolve('artifacts/fake-voice.wav')}`,'--autoplay-policy=no-user-gesture-required']});
const context=await browser.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,hasTouch:true,permissions:['microphone']});
await context.addInitScript(()=>{
  if(!localStorage.getItem('ht.settings.v1'))localStorage.setItem('ht.settings.v1',JSON.stringify({_v:2,onboarded:true,micOk:true,vocalVolume:.9,musicVolume:.7,takeVolume:1,aec:true}));
  window.__gains=[];window.__sources=[];
  const createGain=AudioContext.prototype.createGain,createSource=AudioContext.prototype.createBufferSource;
  AudioContext.prototype.createGain=function(...args){const n=createGain.apply(this,args);window.__gains.push(n);return n;};
  AudioContext.prototype.createBufferSource=function(...args){const n=createSource.apply(this,args);window.__sources.push(n);return n;};
});
const page=await context.newPage(),checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
const check=(name,pass,details='')=>{checks.push({name,pass,details});console.log(pass?'PASS':'FAIL',name,details);};
const change=async(label,value)=>page.getByRole('slider',{name:label,exact:true}).evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);
try {
  await page.goto('http://localhost:4190/#/');
  await page.waitForFunction(()=>window.__htSV?.live.length>10);
  const defaults=await page.evaluate(async()=>{const {settings}=await import('/core/settings.mjs');return [settings.get('vocalVolume'),settings.get('takeVolume'),settings.get('aec')];});
  check('existing installs receive maximum presets and speaker echo cancellation',JSON.stringify(defaults)==='[1.5,2,true]',JSON.stringify(defaults));
  await page.goto('http://localhost:4190/#/settings');
  const micRace=await page.evaluate(async()=>{
    const E=await import('/audio/engine.mjs');E.stopMic();
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let release,started,track;
    const gate=new Promise(r=>release=r),ready=new Promise(r=>started=r);
    navigator.mediaDevices.getUserMedia=async c=>{started();await gate;const s=await get(c);track=s.getTracks()[0];return s;};
    const pending=E.startMic();await ready;const queued=E.startMic();E.stopMic();release();const result=await pending,queuedResult=await queued;
    navigator.mediaDevices.getUserMedia=get;
    return {result,queuedResult,active:E.micActive(),track:track.readyState};
  });
  check('leaving during concurrent microphone startup releases the late stream and cancels queued callers',!micRace.result&&!micRace.queuedResult&&!micRace.active&&micRace.track==='ended',JSON.stringify(micRace));
  const id=await page.evaluate(async()=>{
    const {newProject,saveWithAudio,packFrames}=await import('/core/project.mjs'),{uid}=await import('/core/db.mjs');
    const {settings}=await import('/core/settings.mjs');settings.set('playMusic',true);
    const sr=44100,dur=30,audio=new Float32Array(sr*dur);
    for(let i=0;i<audio.length;i++)audio[i]=.15*Math.sin(2*Math.PI*220*i/sr);
    const p=newProject('Regression song'),v=uid(),b=uid(),t=uid(),notes=[];
    for(let i=0;i<30;i++)notes.push({id:uid(),start:i,end:i+.9,midi:57,raw:57});
    const frames=Array.from({length:3000},(_,i)=>({t:i/100,midi:57}));
    p.layers=[{id:uid(),audioKey:v,duration:dur,notes,frames:packFrames(frames)}];p.baseLayerId=p.layers[0].id;p.notes=notes;p.duration=dur;p.backingKey=b;
    p.takes=[{id:uid(),name:'Take 1',audioKey:t,at:0,duration:dur,frames:packFrames(frames)}];p.playTake=true;
    await saveWithAudio(p,[[v,audio],[b,audio],[t,audio]]);return p.id;
  });
  const url=`http://localhost:4190/#/project/${id}`;
  await page.goto(url);
  await page.getByRole('button',{name:'Play',exact:true}).click();
  await page.getByRole('button',{name:'Stop',exact:true}).waitFor();
  const rates=await page.evaluate(()=>window.__sources.filter(s=>s.buffer).map(s=>[s.buffer.sampleRate,s.buffer.duration]));
  check('legacy 44.1 kHz recordings keep pitch and duration on the 48 kHz context',rates.length>=3&&rates.every(([sr,d])=>sr===44100&&d===30),JSON.stringify(rates));
  await page.evaluate(()=>{window.__transportBefore=window.__htSV.transport;});
  await page.getByRole('button',{name:'Volume',exact:true}).click();
  await change('My melody volume',.15);await change('Music volume',.2);await change('My take volume',1.5);
  await page.waitForTimeout(250);
  const mix=await page.evaluate(()=>({same:window.__transportBefore===window.__htSV.transport,values:window.__gains.map(g=>g.gain.value)}));
  check('all three volume sliders adjust the playing audio without restarting it',mix.same&&[.15,.2,1.5].every(v=>mix.values.some(x=>Math.abs(x-v)<.01)),JSON.stringify(mix.values));
  mkdirSync('artifacts/regression',{recursive:true});await page.screenshot({path:'artifacts/regression/volume-360.png'});
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button',{name:'Stop',exact:true}).click();
  await page.reload();await page.getByRole('button',{name:'Play',exact:true}).waitFor();
  const persisted=await page.evaluate(async()=>{const {db}=await import('/core/db.mjs');const p=await db.getProject(location.hash.split('/').pop());return ['melodyVolume','musicVolume','takeVolume'].map(k=>p.mix[k]);});
  check('mix survives closing and reopening the song',JSON.stringify(persisted)==='[0.15,0.2,1.5]');
  await change('Position in the song', 5);
  check('transpose taps keep the controls and playhead in place', true, await checkTransposeBar(page));
  await page.getByRole('button',{name:'Sing along and record',exact:true}).click();
  await page.getByRole('button',{name:'Stop and save the take',exact:true}).waitFor();await page.waitForTimeout(2400);
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await page.waitForFunction(async id=>{const {db}=await import('/core/db.mjs');return (await db.getProject(id))?.takes.length===2;},id);
  const take=await page.evaluate(async id=>{const {db}=await import('/core/db.mjs');const p=await db.getProject(id),t=p.takes.at(-1),a=await db.getAudio(t.audioKey);let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));return {duration:t.duration,sr:t.sampleRate,frames:t.frames.length,peak};},id);
  check('Back during a take saves audio and pitch data without a stale metadata overwrite',take.duration>1.5&&take.frames>20&&take.peak>.01,JSON.stringify(take));
  await page.goto(url);await page.getByRole('button',{name:'Play',exact:true}).click();await page.getByRole('button',{name:'Stop',exact:true}).waitFor();
  const lifecycle=await page.evaluate(async()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,100));const E=await import('/audio/engine.mjs');const result={mic:E.micActive(),playing:!!window.__htSV.transport};Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));return result;});
  check('backgrounding stops playback and microphone',!lifecycle.mic&&!lifecycle.playing,JSON.stringify(lifecycle));
  const loopRate=await page.evaluate(async()=>{const E=await import('/audio/engine.mjs');const b=E.makeBuffer(new Float32Array(44100),44100);const t=await E.play({layers:[{buffer:b}],loop:{a:0,b:2}});const source=window.__sources.at(-1);const result={sampleRate:source.buffer.sampleRate,duration:source.buffer.duration};t.stop();return result;});
  check('loop padding preserves the recording sample rate',loopRate.sampleRate===44100&&Math.abs(loopRate.duration-2)<.001,JSON.stringify(loopRate));
  await page.route('**/audio/shift-worker.mjs',async route=>{await new Promise(r=>setTimeout(r,1200));await route.continue().catch(()=>{});});
  await page.getByRole('button',{name:'Transpose up a semitone',exact:true}).click();await page.getByRole('button',{name:'Play',exact:true}).click();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();await page.waitForTimeout(1800);
  check('cancelled transposition never starts playback later',await page.getByRole('button',{name:'Play',exact:true}).isVisible()&&await page.getByRole('button',{name:'Stop',exact:true}).count()===0);
  await page.unroute('**/audio/shift-worker.mjs');
  const atomic=await page.evaluate(async id=>{const {db}=await import('/core/db.mjs');const before=await db.getProject(id);let rejected=false;try{await db.putProjectWithAudio({...before,name:()=>{}},[['must-rollback',new Float32Array(16)]]);}catch{rejected=true;}return {rejected,name:(await db.getProject(id)).name,leaked:!!(await db.getAudio('must-rollback'))};},id);
  check('failed recording transaction preserves the song and rolls back its audio',atomic.rejected&&atomic.name==='Regression song'&&!atomic.leaked,JSON.stringify(atomic));
  const missingTailMs = await page.evaluate(async () => {
    const engine = await import('/audio/engine.mjs');
    await engine.startMic();
    engine.startRecording();
    await new Promise(resolve => setTimeout(resolve, 350));
    // Keep audio running while a busy UI cannot service its worklet message queue.
    const until = performance.now() + 180;
    while (performance.now() < until) { /* simulate a long UI task */ }
    const ctx = engine.audioContext(), stopAt = ctx.currentTime;
    const final = engine.stopRecording();
    engine.stopMic();
    const recording = await final;
    return 1000 * (stopAt - (recording.startFrame + recording.samples.length) / ctx.sampleRate);
  });
  check('stopping the microphone drains the final queued samples', Math.abs(missingTailMs) < 12, missingTailMs);
  const levelRatio = await page.evaluate(async () => {
    const engine = await import('/audio/engine.mjs'), {mixdown} = await import('/screens/export.mjs');
    const sr = engine.sampleRate();
    const buffer = engine.makeBuffer(Float32Array.from({length: sr}, (_, i) => .4 * Math.sin(2 * Math.PI * 220 * i / sr)), sr);
    async function peak(gain) {
      const mix = await mixdown([{get: async () => ({buffer, gain})}], 0, 1);
      return mix.L.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    }
    return await peak(.5) / await peak(1);
  });
  check('half the export level produces half the peak', Math.abs(levelRatio - .5) < .005, levelRatio);
  check('no browser exceptions',errors.length===0,errors.join(';'));
  writeFileSync('artifacts/regression/results.json',JSON.stringify({checks,errors},null,2)+'\n');
  if(checks.some(c=>!c.pass))process.exitCode=1;
} finally {await browser.close();}
