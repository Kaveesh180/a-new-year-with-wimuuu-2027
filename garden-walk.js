// Follow the path in world coordinates. Both garden renderers use this camera.
window.createGardenWalk = function createGardenWalk(canvas, homeZ) {
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const camera = { active: false, z: homeZ, y: 2.23, yaw: 0, pitch: .08 };
  const keys = new Set();
  const directions = { w: 1, ArrowUp: 1, s: -1, ArrowDown: -1 };
  let touchDirection = 0;
  let touchId = null;
  let drag = null;
  let lastFrame = null;
  let velocity = 0;
  let distance = 0;

  function release() {
    keys.clear();
    touchDirection = 0;
    touchId = null;
    drag = null;
  }

  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
  document.addEventListener('keydown', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!camera.active || !Object.hasOwn(directions, key) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    keys.add(key);
  });
  document.addEventListener('keyup', event => {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  });
  document.querySelectorAll('[data-walk-direction]').forEach(button => {
    button.addEventListener('pointerdown', event => {
      if (!camera.active || touchId !== null || event.button !== 0) return;
      event.preventDefault();
      touchId = event.pointerId;
      touchDirection = Number(button.dataset.walkDirection);
      button.setPointerCapture(event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => {
        if (event.pointerId !== touchId) return;
        touchId = null;
        touchDirection = 0;
      });
    }
    button.addEventListener('click', event => {
      // Keyboard or assistive-technology activation takes one step.
      if (camera.active && event.detail === 0) {
        camera.z = clamp(camera.z - Number(button.dataset.walkDirection) * .9, -25, homeZ);
      }
    });
  });
  canvas.addEventListener('pointerdown', event => {
    if (!camera.active || drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    camera.yaw = clamp(camera.yaw - (event.clientX - drag.x) * .004, -.55, .55);
    camera.pitch = clamp(camera.pitch + (event.clientY - drag.y) * .003, -.15, .36);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    camera,
    setActive(active) {
      release();
      camera.active = active;
      camera.z = homeZ;
      camera.y = 2.23;
      camera.yaw = 0;
      camera.pitch = .08;
      velocity = distance = 0;
      lastFrame = null;
    },
    update(now) {
      if (!camera.active) return;
      const seconds = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, .05);
      lastFrame = now;
      const keyboardDirection = Number(keys.has('w') || keys.has('ArrowUp')) - Number(keys.has('s') || keys.has('ArrowDown'));
      velocity += ((touchDirection || keyboardDirection) * 2.8 - velocity) * (1 - Math.exp(-seconds * 14));
      const nextZ = clamp(camera.z - velocity * seconds, -25, homeZ);
      const step = Math.abs(nextZ - camera.z);
      distance += step;
      camera.z = nextZ;
      camera.y = 2.23 + (reduceMotion.matches ? 0 : Math.sin(distance * 7) * Math.min(.04, step * .85));
    }
  };
};
