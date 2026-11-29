import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutputDisplayClock, usesA13Buffer } from '../www/audio/output-clock.mjs';

test('only native Android SM-A135 family models receive the larger audio buffer', () => {
  const agent = model => `Mozilla/5.0 (Linux; Android 14; ${model} Build/UP1A; wv)`;
  for (const model of ['SM-A135U', 'SM-A135F', 'SM-A135M']) assert.ok(usesA13Buffer('android', agent(model)));
  for (const model of ['SM-A136U', 'Pixel 7', 'SM-S918B', 'K']) assert.equal(usesA13Buffer('android', agent(model)), false);
  for (const platform of ['ios', 'web']) assert.equal(usesA13Buffer(platform, agent('SM-A135U')), false);
});

test('a 60 Hz cursor advances smoothly while the output updates in 21 ms blocks', () => {
  const buffer = 1024 / 48000;
  const context = { currentTime: 0, baseLatency: buffer, outputLatency: .04, state: 'running' };
  const clock = createOutputDisplayClock(context);
  let previousBlock = -1, repeatedBlocks = 0;
  for (let frame = 0; frame < 300; frame++) {
    const time = frame / 60, block = Math.floor(time / buffer) * buffer;
    context.currentTime = 2 + block + .04;
    context.getOutputTimestamp = () => ({contextTime: 2 + block, performanceTime: 1000 + block * 1000});
    if (block === previousBlock) repeatedBlocks++;
    previousBlock = block;
    assert.ok(Math.abs(clock(1000 + time * 1000) - (2 + time)) < .00001);
  }
  assert.ok(repeatedBlocks > 50);
});

test('the cursor stops extrapolating if the device stops advancing', () => {
  const context = { currentTime: 2, baseLatency: .02, outputLatency: .04, state: 'running',
    getOutputTimestamp: () => ({contextTime: 1.94, performanceTime: 1000}) };
  const clock = createOutputDisplayClock(context);
  assert.equal(clock(1000), 1.94);
  assert.equal(clock(1010), 1.95);
  assert.equal(clock(1250), 1.96);
  assert.equal(clock(1800), 1.96);
  context.state = 'suspended';
  assert.equal(clock(2500), 1.96);
});

test('missing and unusable hardware timestamps fall back to the audio clock', () => {
  const context = {currentTime: 2, baseLatency: .02, outputLatency: .04, state:'running'};
  for (const stamp of [null, {contextTime:0,performanceTime:0}, {contextTime:1.94,performanceTime:1}, {contextTime:3,performanceTime:1000}]) {
    if (stamp) context.getOutputTimestamp = () => stamp;
    assert.equal(createOutputDisplayClock(context)(1000), 1.94);
  }
});
