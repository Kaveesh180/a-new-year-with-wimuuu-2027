'use strict';

// Play one quiet sample at the instant a rocket bursts.
const fireworkSound = (() => {
  let context;
  let output;
  let sample;
  let loading;
  let lastPop = -Infinity;

  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext();
        output = context.createGain();
        output.gain.value = 1;
        output.connect(context.destination);
      }
      if (context.state !== 'running') context.resume().catch(() => {});
      loading ??= fetch('firework-pop.mp3').then(response => {
        if (!response.ok) throw new Error('Firework sound unavailable');
        return response.arrayBuffer();
      }).then(data => context.decodeAudioData(data))
        .then(buffer => { sample = buffer; })
        .catch(() => { loading = null; });
    } catch {
      // The animation still works on devices without audio support.
    }
  }

  function setMuted(muted) {
    if (!context || !output) return;
    output.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .02);
  }

  function play(horizontalPosition) {
    if (!sample || context.state !== 'running' || document.hidden) return;
    const now = context.currentTime;
    if (now - lastPop < .16) return;
    lastPop = now;

    const pop = context.createBufferSource();
    pop.buffer = sample;
    pop.playbackRate.value = .94 + Math.random() * .14;
    const level = context.createGain();
    level.gain.value = .12 + Math.random() * .035;
    pop.connect(level);

    const pan = context.createStereoPanner?.();
    if (pan) {
      pan.pan.value = (horizontalPosition * 2 - 1) * .34;
      level.connect(pan);
      pan.connect(output);
    } else {
      level.connect(output);
    }

    pop.start(now);
  }

  return { unlock, setMuted, play };
})();
