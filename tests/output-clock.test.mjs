import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutputDisplayClock } from '../www/audio/output-clock.mjs';

test('a smoothly advancing low-latency clock keeps its original visual timing', () => {
  const context = {state:'running', currentTime:1, baseLatency:.005, outputLatency:.02,
    getOutputTimestamp() { throw Error('Smooth clock requires no correction'); }};
  const read = createOutputDisplayClock(context);
  for (let i = 0; i < 100; i++) {
    context.currentTime = 1 + i / 60;
    assert.equal(read(1000 + i * 1000 / 60), context.currentTime - .025);
  }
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

test('a coarse clock with no hardware timestamps can move between blocks and stops when output stops', () => {
  const ctx = {currentTime:2, baseLatency:.025, state:'running', getOutputTimestamp() {throw Error('unsupported on this route');}};
  const read = createOutputDisplayClock(ctx);
  const start = read(1000), middle = read(1016);
  assert.ok(middle > start && middle <= ctx.currentTime);
  assert.equal(read(1100),2);
  assert.equal(read(1900),2);
});
