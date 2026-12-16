// The same location cues drive live Web Audio and the recorded walk.
// Original sample rates and playback speeds. No voice synthesis or pitch manipulation.
export function streetSound() {
  let context,
    ambient,
    master,
    ready = false,
    ring = false,
    nextCup = 0,
    active = false;
  const sounds = {},
    sources = new Set();
  function leave() {
    active = ring = false;
    nextCup = 0;
    for (const n of sources) {
      n.stop();
      n.disconnect();
    }
    sources.clear();
    ambient = null;
  }
  function play(id, level, pan, loop = false) {
    const src = context.createBufferSource(),
      amp = context.createGain(),
      stereo = context.createStereoPanner();
    src.buffer = sounds[id];
    src.loop = loop;
    amp.gain.value = level;
    stereo.pan.value = pan;
    src.connect(amp).connect(stereo).connect(master);
    src.onended = () => {
      sources.delete(src);
      src.disconnect();
    };
    sources.add(src);
    src.start();
    return { amp, stereo };
  }
  function update(ctx, foot, s, muted, cam) {
    if (s.mode !== 3 || !foot) {
      if (active) leave();
      return;
    }
    if (!ctx || muted || s.paused) return;
    if (ctx !== context) {
      context = ctx;
      master = ctx.createGain();
      master.connect(ctx.destination);
      Promise.all(
        Object.entries(QUAY_SOUNDS).map(async ([id, data]) => {
          sounds[id] = await ctx.decodeAudioData(
            Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
          );
        }),
      )
        .then(() => {
          ready = true;
        })
        .catch(() => {
          ready = false;
        });
    }
    if (!ready) return;
    if (!active) {
      active = true;
      ambient = play('beach-seagull1', 0, -0.16, true);
    }
    const x = cam.position.x,
      z = cam.position.z,
      dx = -101.3 - x,
      dz = -14.6 - z,
      r = Math.hypot(dx, dz);
    const pan = Math.max(
      -0.88,
      Math.min(
        0.88,
        (cam.matrixWorld.elements[0] * dx + cam.matrixWorld.elements[2] * dz) / Math.max(0.1, r),
      ),
    );
    ambient.amp.gain.setTargetAtTime(
      0.036 + 0.051 / (1 + Math.abs(z + 9) * 0.18),
      ctx.currentTime,
      0.29,
    );
    ambient.stereo.pan.setTargetAtTime(-pan * 0.33, ctx.currentTime, 0.3);
    if (!ring && z < -11.56) {
      play('bicycle-bell1', 0.082, -0.69);
      ring = true;
    }
  }
  return { leave, update };
}
