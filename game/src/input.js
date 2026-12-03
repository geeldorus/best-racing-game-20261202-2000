// Keyboard and mouse input: driving keys held down, menu keys as taps, and
// clickable buttons registered by the menu screens each frame.
export const keys = {};
export const taps = new Set();
let mouseX = 0, mouseY = 0, mouseDown = false;

export function installInput(canvas, onTap, onClick) {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys[k]) { taps.add(k); onTap(k); }
    keys[k] = true;
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouseDown = true;
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    onClick(mouseX, mouseY);
  });
  addEventListener('pointerup', () => { mouseDown = false; });
}

export function driveInput() {
  return {
    steer: (keys['arrowleft'] || keys['a'] ? -1 : 0) + (keys['arrowright'] || keys['d'] ? 1 : 0),
    throttle: !!(keys['arrowup'] || keys['w']),
    brake: !!(keys['arrowdown'] || keys['s']),
    nitro: !!(keys['shift'] || keys['x']),
    handbrake: !!keys[' '],
  };
}
export function mouseState() { return { x: mouseX, y: mouseY, down: mouseDown }; }
export function clearTaps() { taps.clear(); }
