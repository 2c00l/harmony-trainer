(async () => {
  const hints = new WeakMap(), DeviceContext = window.AudioContext;
  let openings = 0;
  window.AudioContext = class extends DeviceContext {
    constructor(options) {
      const hint = window.__probeLatency || options?.latencyHint;
      super({...options, latencyHint:hint});
      hints.set(this, hint);
      openings++;
    }
  };
  const load = path => import(new URL(path, document.baseURI).href);
  const E = await load('/audio/engine.mjs');
  const { settings } = await load('/core/settings.mjs');
  const { uid } = await load('/core/db.mjs');
  const { newProject, packFrames, saveWithAudio } = await load('/core/project.mjs');
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function until(read, label, timeout = 15000) {
    const end = performance.now() + timeout;
    while (!read() && performance.now() < end) await delay(40);
    if (!read()) throw Error('Timed out waiting for ' + label);
  }
  const button = label => Array.from(document.querySelectorAll('button')).find(el => el.getAttribute('aria-label') === label);
  let output;
  const originalConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    if (this instanceof DynamicsCompressorNode && target === this.context.destination) output = this;
    return originalConnect.call(this, target, ...args);
  };
  settings.meta('onboarded', true);
  settings.meta('micOk', true);
  location.hash = '#/settings';
  await until(() => document.querySelector('.screen') && !window.__htSV, 'settings');
  const seconds = 30, sr = 44100, project = newProject('A13 rendered audio'), audioKey = uid();
  const samples = Float32Array.from({length: seconds * sr}, (_, i) => {
    const t = i / sr;
    return .25 * Math.sin(2 * Math.PI * (330 * t + 50 * Math.max(0, t - 2) ** 2));
  });
  const frames = Array.from({length: seconds * 100}, (_, i) => ({t: i / 100, midi: 64 + 5 * Math.sin(i / 30)}));
  project.notes = Array.from({length: seconds * 4}, (_, i) => ({id: uid(), start: i / 4, end: (i + .95) / 4, midi: 60 + i % 13, raw: 60 + i % 13}));
  project.layers = [{id: uid(), audioKey, duration: seconds, sampleRate: sr, notes: project.notes, frames: packFrames(frames)}];
  project.baseLayerId = project.layers[0].id;
  project.duration = seconds;
  project.imported = true;
  await saveWithAudio(project, [[audioKey, samples]]);
  location.hash = '#/project/' + project.id;
  await until(() => button('Play'), 'project player');
  await E.ensureContext();
  if (!output) throw Error('Could not attach to the final project compressor');

  let bytes, pending;
  window.renderProbe = {
    start(mic) {
      settings.set('singAlong', mic);
      const ctx = E.audioContext();
      const beforePlay = openings;
      const view = window.__htSV, render = view.roll.render;
      const frames = [];
      let slider;
      view.roll.render = function (...args) {
        const result = render.apply(this, args);
        if (view.transport && this.s.now >= .5 && this.s.now < 29.5) {
          if (!slider?.isConnected) slider = document.querySelector('input.pos');
          frames.push([performance.now(), this.s.now, slider?.valueAsNumber ?? null, ctx.currentTime]);
        }
        return result;
      };
      const tap = ctx.createMediaStreamDestination();
      output.connect(tap);
      const recorder = new MediaRecorder(tap.stream, {mimeType: 'audio/webm;codecs=opus'});
      const chunks = [];
      recorder.ondataavailable = e => chunks.push(e.data);
      const blob = new Promise((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, {type: recorder.mimeType}));
        recorder.onerror = e => reject(e.error);
      });
      pending = (async () => {
        recorder.start();
        try {
          button('Play').click();
          await until(() => window.__htSV?.transport, 'audio transport');
          const initial = performance.now(), timestamps = [];
          while (window.__htSV?.transport && performance.now() - initial < 45000) {
            const stamp = ctx.getOutputTimestamp();
            timestamps.push([performance.now() - initial, stamp.contextTime, stamp.performanceTime]);
            await delay(50);
          }
          if (window.__htSV?.transport) throw Error('Transport failed to reach the end');
          await delay(500);
          recorder.stop();
          bytes = new Uint8Array(await (await blob).arrayBuffer());
          return {mic, latencyHint:hints.get(ctx), outputsOpenedDuringPlay:openings-beforePlay, sameOutput:E.audioContext()===ctx,
            sampleRate: ctx.sampleRate, baseLatency: ctx.baseLatency, length: bytes.length, timestamps, frames};
        } finally {
          view.roll.render = render;
          if (recorder.state !== 'inactive') recorder.stop();
          output.disconnect(tap);
          tap.stream.getTracks().forEach(track => track.stop());
        }
      })();
      return true;
    },
    ready: () => !!window.__htSV?.transport,
    mic: () => E.micActive(),
    finish: () => pending,
    chunk: offset => btoa(String.fromCharCode(...bytes.subarray(offset, offset + 24576))),
    async outputModes() {
      const song = E.audioContext(), saved = location.hash;
      location.hash = '#/';
      await until(() => E.micActive() && E.audioContext() !== song, 'live tuner microphone');
      const tuner = E.audioContext();
      location.hash = saved;
      await until(() => button('Play') && E.audioContext() && E.audioContext() !== tuner, 'reopened song');
      const reopened = await E.ensureContext();
      return {firstSong:hints.get(song), liveMic:hints.get(tuner), reopenedSong:hints.get(reopened),
        liveBaseMs:tuner.baseLatency*1000, songBaseMs:reopened.baseLatency*1000};
    },
  };
  return true;
})()
