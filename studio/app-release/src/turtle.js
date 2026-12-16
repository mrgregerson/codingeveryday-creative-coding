export function makeTurtle(send) {
  let x = 160;
  let y = 225;
  let direction = 0;
  let down = true;
  let visible = true;
  let stroke = 'black';
  let width = 1;
  let drawing = [];
  let dirty = false;
  let shown = false;
  let pace = 5;
  const radians = angle => angle * Math.PI / 180;
  const turn = angle => { direction = ((angle % 360) + 360) % 360; };
  function go(nextX, nextY) {
    if (![nextX, nextY].every(Number.isFinite)) throw new Error('Turtle coordinates must be valid numbers.');
    if (down) {
      if (drawing.length >= 5000) throw new Error('Too many turtle moves in one drawing batch.');
      drawing.push(['line', [x, y, nextX, nextY], stroke, stroke, width]);
    }
    x = nextX;
    y = nextY;
  }
  function forward(distance) {
    const heading = radians(direction);
    go(x + distance * Math.sin(heading), y - distance * Math.cos(heading));
  }
  function arc(angle, radius, side) {
    const start = radians(direction);
    const centerX = x + side * radius * Math.cos(start);
    const centerY = y + side * radius * Math.sin(start);
    const steps = Math.max(1, Math.min(180, Math.ceil(Math.abs(angle) / 5)));
    for (let i = 1; i <= steps; i++) {
      const heading = start + radians(side * angle * i / steps);
      go(centerX - side * radius * Math.cos(heading), centerY - side * radius * Math.sin(heading));
    }
    turn(direction + side * angle);
  }
  const actions = {
    moveForward: (distance = 25) => forward(Number(distance)),
    moveBackward: (distance = 25) => forward(-Number(distance)),
    move: (dx, dy) => go(x + Number(dx), y + Number(dy)),
    moveTo: (left, top) => go(Number(left), Number(top)),
    dot(radius = width) {
      if (!Number.isFinite(Number(radius))) throw new Error('Dot radius must be a valid number.');
      drawing.push(['circle', [x, y, Math.max(0, Number(radius))], stroke, stroke, 0]);
    },
    turnRight: (angle = 90) => turn(direction + Number(angle)),
    turnLeft: (angle = 90) => turn(direction - Number(angle)),
    turnTo: angle => turn(Number(angle)),
    arcRight: (angle, radius) => arc(Number(angle), Number(radius), 1),
    arcLeft: (angle, radius) => arc(Number(angle), Number(radius), -1),
    getX: () => Math.round(x * 1e8) / 1e8,
    getY: () => Math.round(y * 1e8) / 1e8,
    getDirection: () => direction,
    penUp: () => { down = false; },
    penDown: () => { down = true; },
    penWidth: value => { width = Math.max(0, Math.min(450, Number(value) || 0)); },
    penColor: value => { stroke = color(value, stroke); },
    penRGB: (r, g, b, a = 1) => { stroke = color(`rgba(${r}, ${g}, ${b}, ${a})`, stroke); },
    show: () => { visible = true; },
    hide: () => { visible = false; },
    speed: value => { pace = Math.max(0, Math.min(10, Number(value) || 0)); }
  };
  return {
    commands: Object.fromEntries(Object.entries(actions).map(([name, action]) => [name, (...args) => {
      if (name.startsWith('get')) return action();
      action(...args);
      if (!Number.isFinite(direction)) throw new Error('Turtle angles must be valid numbers.');
      shown = dirty = true;
    }])),
    flush(screen, changedScreen) {
      if (!dirty && !(shown && changedScreen)) return;
      send('turtle', { screen, x, y, direction, visible, pace, drawing });
      dirty = false;
      drawing = [];
    }
  };
}
