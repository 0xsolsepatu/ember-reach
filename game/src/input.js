/* Ember Reach: keyboard and mouse input, plus the click-to-set waypoint. */

const THRUST_KEYS = {
  ArrowUp: -Math.PI / 2,
  KeyW: -Math.PI / 2,
  ArrowDown: Math.PI / 2,
  KeyS: Math.PI / 2,
  ArrowLeft: Math.PI,
  KeyA: Math.PI,
  ArrowRight: 0,
  KeyD: 0,
};

/** Fresh input state: nothing pressed, no waypoint. */
export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false },
    waypoint: null,
  };
}

/** Attach listeners to the window; returns a detach function. */
export function attachInput(input, canvas) {
  const onKeyDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    input.keys.add(e.code);
  };
  const onKeyUp = (e) => input.keys.delete(e.code);
  const onBlur = () => input.keys.clear();
  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
  };
  const onClick = (e) => {
    onMouseMove(e);
    input.mouse.clicked = true;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('click', onClick);
  };
}

/** The thrust direction from held keys (8-way), or null when nothing is held. */
export function thrustDirection(input) {
  let dx = 0;
  let dy = 0;
  for (const [code, angle] of Object.entries(THRUST_KEYS)) {
    if (!input.keys.has(code)) continue;
    dx += Math.cos(angle);
    dy += Math.sin(angle);
  }
  if (dx === 0 && dy === 0) return null;
  return Math.atan2(dy, dx);
}

/** True while the scan key (E or Space) is held. */
export function scanHeld(input) {
  return input.keys.has('KeyE') || input.keys.has('Space');
}

/** True on the frame Enter was pressed (consumes the press). */
export function consumeConfirm(input) {
  if (input.keys.has('Enter')) {
    input.keys.delete('Enter');
    return true;
  }
  return false;
}

/** True on the frame R was pressed (consumes the press). */
export function consumeRestart(input) {
  if (input.keys.has('KeyR')) {
    input.keys.delete('KeyR');
    return true;
  }
  return false;
}
