// Some audio engines render one buffer across several display frames.
export function createOutputDisplayClock(context) {
  let lastFrame = -1, lastSeenAt = 0, lastPosition = -Infinity;
  let lastRaw = -1, lastReadAt = -Infinity, coarse = false;
  let rawSeenAt = 0, quantum = 0, timestampsAvailable = true;
  return function read(nowMs) {
    const rendered = context.currentTime;
    const buffer = context.baseLatency || 0;
    const latency = buffer + (context.outputLatency || 0);
    let position = rendered - latency;
    if (context.state !== 'running' && Number.isFinite(lastPosition)) return lastPosition;
    const interval = nowMs - lastReadAt;
    coarse ||= buffer >= 1 / 60 || (rendered === lastRaw && interval >= 5 && interval < 100) || position < lastPosition;
    if (rendered !== lastRaw) {
      const step = rendered - lastRaw;
      if (lastRaw >= 0 && step > 0 && step <= .15) quantum = step;
      rawSeenAt = nowMs;
    }
    lastRaw = rendered;
    lastReadAt = nowMs;
    const block = buffer || quantum;
    let stamp;
    if (coarse && timestampsAvailable && typeof context.getOutputTimestamp === 'function') {
      try { stamp = context.getOutputTimestamp(); } catch { timestampsAvailable = false; }
    }
    if (coarse && block > 0) {
      // With no hardware timestamp, interpolate for at most one observed block.
      // An engine that omits latency can still display already rendered audio.
      const behind = latency || block;
      position = Math.min(rendered, rendered - behind + Math.min(block, Math.max(0, nowMs - rawSeenAt) / 1000));
    }
    if (stamp?.contextTime > 0 && stamp.performanceTime > 0 && stamp.contextTime <= rendered) {
      if (stamp.contextTime !== lastFrame) {
        lastFrame = stamp.contextTime;
        lastSeenAt = nowMs;
      }
      // If the output stops reporting new frames, it can only coast for one buffer.
      const until = Math.min(nowMs, lastSeenAt + block * 1000);
      const elapsed = (until - stamp.performanceTime) / 1000;
      if (Math.abs(elapsed) <= Math.max(.1, 2 * latency)) {
        position = Math.min(rendered, stamp.contextTime + elapsed);
      }
    }
    lastPosition = Math.max(lastPosition, position);
    return lastPosition;
  };
}
