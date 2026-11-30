import test from 'node:test';
import assert from 'node:assert/strict';
let id = 0;
async function load(value) {
  let stored = JSON.stringify(value);
  globalThis.localStorage = { getItem: () => stored, setItem: (_,v) => { stored = v; } };
  return (await import(`../www/core/settings.mjs?settings-test=${id++}`)).settings;
}
test('legacy volume presets migrate and explicit microphone settings from before version 3 survive', async () => {
  const old = await load({ _v:2, vocalVolume:.9, musicVolume:.7, takeVolume:1, aec:true, onboarded:true, micOk:true, latency:{wired:.05} });
  assert.equal(old.get('vocalVolume'),1.5); assert.equal(old.get('musicVolume'),1.5); assert.equal(old.get('takeVolume'),2); assert.equal(old.get('aec'),true);
  assert.equal(old.meta('micOk'),true); assert.deepEqual(old.meta('latency'),{wired:.05});
  const custom = await load({ _v:2, vocalVolume:.6, musicVolume:0, takeVolume:1.5, aec:false });
  assert.equal(custom.get('aec'),false);
  assert.equal(custom.get('vocalVolume'),.6); assert.equal(custom.get('musicVolume'),0); assert.equal(custom.get('takeVolume'),1.5);
  custom.set('vocalVolume',.45);
  const again = (await import(`../www/core/settings.mjs?settings-test=${id++}`)).settings;
  assert.equal(again.get('vocalVolume'),.45);
  again.reset(); assert.equal(again.get('vocalVolume'),1.5); assert.equal(again.get('aec'),true);
});

test('speaker echo cancellation defaults on, upgrades the old default once, and remembers later choices', async () => {
  const fresh = await load(null);
  assert.equal(fresh.get('aec'), true);
  assert.equal(fresh.get('audioMode'), 'auto');
  for (const version of [3, 4, 5]) {
    const upgraded = await load({ _v: version, aec: false, audioMode: 'headphones' });
    assert.equal(upgraded.get('aec'), true);
    assert.equal(upgraded.get('audioMode'), 'headphones');
    upgraded.set('aec', false);
    const reopened = (await import(`../www/core/settings.mjs?settings-test=${id++}`)).settings;
    assert.equal(reopened.get('aec'), false);
    reopened.reset();
    assert.equal(reopened.get('aec'), true);
  }
  const currentMix = await load({ _v: 5, aec: true, vocalVolume: .35, takeVolume: 1.25 });
  assert.equal(currentMix.get('aec'), true);
  assert.equal(currentMix.get('vocalVolume'), .35);
  assert.equal(currentMix.get('takeVolume'), 1.25);
});

test('all four factory sliders start and reset at maximum, and only old presets migrate', async () => {
  const keys = ['vocalVolume','melodyVolume','musicVolume','takeVolume'];
  const levels = s => keys.map(k => s.get(k));
  assert.deepEqual(levels(await load({})), [1.5,1.5,1.5,2]);
  const s = await load({_v:4, vocalVolume:.35, melodyVolume:1, musicVolume:0, takeVolume:1.25});
  assert.deepEqual(levels(s), [1.5,1.5,0,2]);
  s.set('takeVolume',1.25);
  const reopened = (await import(`../www/core/settings.mjs?settings-test=${id++}`)).settings;
  assert.equal(reopened.get('takeVolume'),1.25);
  reopened.reset();
  assert.deepEqual(levels(reopened), [1.5,1.5,1.5,2]);
  const oldCustom = await load({_v:2, vocalVolume:1, musicVolume:.5});
  assert.deepEqual(levels(oldCustom), [1,1,.5,2]);
});
