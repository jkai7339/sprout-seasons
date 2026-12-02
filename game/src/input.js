// Keyboard and mouse, read once a frame: the mouse in canvas pixels, clicks as a queue, and
// keys as "held" plus "pressed this frame" (cleared by endFrame, so a press fires once).
export function createInput(canvas) {
  const mouse = { x: 0, y: 0, inside: false };
  const clicks = [];
  const held = new Set();
  const pressed = new Set();

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    clicks.push({ x: p.x, y: p.y });
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });

  return {
    mouse,
    isDown(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    consumeClick() {
      return clicks.shift() ?? null;
    },
    peekClick() {
      return clicks[0] ?? null;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
