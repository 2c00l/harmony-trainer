// WebKit compatibility with a deterministic singing tone; not a physical-iPhone test.
import { webkit } from 'playwright';
import { checkTransposeBar } from './check-transpose-bar.mjs';
import { mkdirSync,writeFileSync } from 'node:fs';
const browser=await webkit.launch();
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true});
await context.addInitScript(()=>{
  localStorage.setItem('ht.settings.v1',JSON.stringify({onboarded:true,micOk:true}));
});
function installFakeMicrophone(){
  navigator.mediaDevices.getUserMedia=async constraints=>{
    try {
    window.__micConstraints=constraints;
    const c=(await import(new URL('/audio/engine.mjs',location.href).href)).audioContext(),dest=c.createMediaStreamDestination();
    const s=c.createOscillator(),g=c.createGain();s.frequency.value=220;g.gain.value=.2;s.connect(g).connect(dest);s.start();await c.resume();
    window.__testInputs??=[];window.__testInputs.push(s);
    return dest.stream;
    }catch(e){window.__testMicError=String(e);throw e;}
  };
}
const page=await context.newPage(),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')console.log('WebKit console:',m.text());});
const check=(name,pass,detail)=>{checks.push({name,pass,detail});console.log(pass?'PASS':'FAIL',name,JSON.stringify(detail));};
try {
  // WebKit blocks port 4190 (Sieve); use an unrestricted local test port.
  await page.goto('http://127.0.0.1:4173/#/',{waitUntil:'domcontentloaded'});
  await page.evaluate(installFakeMicrophone);
  await page.getByRole('heading',{name:'Live',exact:true}).click();
  console.log('audio preflight',await page.evaluate(async()=>{const E=await import(new URL('/audio/engine.mjs',location.href).href);let ensure;try{await E.ensureContext();ensure='ready';}catch(e){ensure=String(e);}return {ensure,secure:isSecureContext,mock:navigator.mediaDevices.getUserMedia.toString(),constraints:window.__micConstraints};}));
  const micButton=page.getByRole('button',{name:'Turn on microphone',exact:true});
  if(await micButton.isVisible())await micButton.click();
  await page.waitForFunction(()=>window.__htSV?.live.filter(f=>f.midi!=null).length>20,{},{timeout:30000});
  const mic=await page.evaluate(()=>({frames:window.__htSV.live.length,last:window.__htSV.live.at(-1).midi,constraints:window.__micConstraints}));
  check('WebKit AudioWorklet and live pitch worker track a singing tone',Math.abs(mic.last-57)<.1,mic);
  const echo = await page.evaluate(async () => {
    const {settings} = await import('/core/settings.mjs');
    const engine = await import('/audio/engine.mjs');
    const capture = async mode => {
      settings.set('audioMode', mode);
      await engine.startMic();
      return window.__micConstraints.audio.echoCancellation;
    };
    const speaker = await capture('speaker');
    const headphones = await capture('headphones');
    await capture('auto');
    return {speaker, headphones};
  });
  check('speaker capture requests echo cancellation and headphones bypass it',echo.speaker===true&&echo.headphones===false,echo);
  await page.getByRole('button',{name:'Record my voice',exact:true}).click();
  await page.getByRole('button',{name:'Record',exact:true}).click();
  await page.waitForTimeout(2400);
  await page.getByRole('button',{name:'Stop recording',exact:true}).click();
  await page.getByRole('button',{name:'Play',exact:true}).waitFor({timeout:30000});
  check('transpose taps keep the controls and playhead in place',true,await checkTransposeBar(page));
  await page.getByRole('button',{name:'Play',exact:true}).click();
  await page.getByRole('button',{name:'Stop',exact:true}).waitFor();
  await page.getByRole('button',{name:'Volume',exact:true}).click();
  check('WebKit records, finds notes, plays and opens mix controls',await page.getByRole('slider',{name:'My melody volume',exact:true}).isVisible());
  const bounds=await page.evaluate(()=>({view:innerWidth,width:document.documentElement.scrollWidth}));
  check('390px layout has no horizontal overflow',bounds.width<=bounds.view,bounds);
  mkdirSync('artifacts/webkit',{recursive:true});await page.screenshot({path:'artifacts/webkit/mix.png'});
  await page.getByRole('button',{name:'Done',exact:true}).click();await page.locator('.sheet').waitFor({state:'detached'});
  const stopButton=page.getByRole('button',{name:'Stop',exact:true});if(await stopButton.isVisible())await stopButton.click();
  await page.getByRole('button',{name:'Practice section and speed',exact:true}).click();
  await page.getByRole('button',{name:'50%',exact:true}).click();await page.getByRole('switch',{name:'Repeat section',exact:true}).click();
  await page.locator('.sheet').getByRole('button',{name:'Play',exact:true}).click();await stopButton.waitFor();await page.waitForTimeout(5500);
  const practice=await page.evaluate(()=>({rate:window.__htSV.transport.rate,loop:window.__htSV.transport.loop,heard:window.__htSV.transport.heard()}));
  check('WebKit prepares half-speed audio and repeats the selected section',practice.rate===.5&&practice.loop&&practice.heard>=practice.loop.a&&practice.heard<practice.loop.b,practice);
  await stopButton.click();
  check('no WebKit exceptions',errors.length===0,errors);
  writeFileSync('artifacts/webkit/results.json',JSON.stringify({checks,errors},null,2)+'\n');
  if(checks.some(c=>!c.pass))process.exitCode=1;
} catch(error) {
  mkdirSync('artifacts/webkit',{recursive:true});
  await page.screenshot({path:'artifacts/webkit/failure.png'}).catch(()=>{});
  const state=await page.evaluate(async()=>{const E=await import(new URL('/audio/engine.mjs',location.href).href);let micError;try{await E.startMic();}catch(e){micError=String(e)+' '+e.stack;}return {text:document.body.innerText,audio:typeof AudioContext,worklet:typeof AudioWorkletNode,live:window.__htSV?.live.length,state:E.audioContext()?.state,micError,testMicError:window.__testMicError,constraints:window.__micConstraints,testInputs:window.__testInputs?.length};}).catch(()=>null);
  writeFileSync('artifacts/webkit/failure.json',JSON.stringify({error:String(error),errors,state},null,2));
  throw error;
} finally {await browser.close();}
