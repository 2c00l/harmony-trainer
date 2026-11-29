export function usesA13Buffer(platform, userAgent) {
  return platform === 'android' && /\bSM-A135[A-Z0-9]*\b/i.test(userAgent);
}

// The A13 can render one audio buffer across more than one display frame.
// Map the device's output position to the display time between buffer updates.
export function createOutputDisplayClock(context) {
  let lastFrame = -1, lastSeenAt = 0, lastPosition = -Infinity;
  return function read(nowMs) {
    const rendered = context.currentTime;
    const buffer = context.baseLatency || 0;
    const latency = buffer + (context.outputLatency || 0);
    let position = rendered - latency;
    if (context.state !== 'running' && Number.isFinite(lastPosition)) return lastPosition;
    const stamp = context.getOutputTimestamp?.();
    if (stamp?.contextTime > 0 && stamp.performanceTime > 0 && stamp.contextTime <= rendered) {
      if (stamp.contextTime !== lastFrame) {
        lastFrame = stamp.contextTime;
        lastSeenAt = nowMs;
      }
      // If the output stops reporting new frames, it can only coast for one buffer.
      const until = Math.min(nowMs, lastSeenAt + buffer * 1000);
      const elapsed = (until - stamp.performanceTime) / 1000;
      if (Math.abs(elapsed) <= Math.max(.1, 2 * latency)) {
        position = Math.min(rendered, stamp.contextTime + elapsed);
      }
    }
    lastPosition = Math.max(lastPosition, position);
    return lastPosition;
  };
}
