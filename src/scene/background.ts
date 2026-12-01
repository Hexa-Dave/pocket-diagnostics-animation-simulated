import { Container, Graphics } from 'pixi.js';
import type { NodeDefinition, NodePosition } from '../nodes/node-config';

const SCENE_WIDTH = 1750;
const SCENE_HEIGHT = 900;
const ORBIT_RADIUS = 215;
const ORBIT_START_ANGLE = Math.PI / 4;
const ORBIT_SWEEP = Math.PI * 1.5;

export function createBackground(
  root: Container,
  enginePosition: NodePosition,
  departments: NodeDefinition[]
): void {
  root.addChild(new Graphics().rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT).fill(0xf4f7f8));
  createDepartmentOrbit(root, enginePosition, departments);
}

function createDepartmentOrbit(
  root: Container,
  center: NodePosition,
  departments: NodeDefinition[]
): void {
  const orbit = new Graphics();
  const segments = 72;
  for (let index = 0; index <= segments; index += 1) {
    const angle = ORBIT_START_ANGLE + ORBIT_SWEEP * (index / segments);
    const x = center.x + Math.cos(angle) * ORBIT_RADIUS;
    const y = center.y + Math.sin(angle) * ORBIT_RADIUS;
    if (index === 0) {
      orbit.moveTo(x, y);
    } else {
      orbit.lineTo(x, y);
    }
  }
  orbit.stroke({ color: 0xc7d2d7, alpha: 0.9, width: 5 });
  root.addChild(orbit);

  for (const department of departments) {
    const dx = department.position.x - center.x;
    const dy = department.position.y - center.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) {
      throw new Error(`Department node "${department.id}" overlaps the central engine`);
    }
    const unitX = dx / distance;
    const unitY = dy / distance;
    const markerX = center.x + unitX * ORBIT_RADIUS;
    const markerY = center.y + unitY * ORBIT_RADIUS;
    const connectorStart = ORBIT_RADIUS + 12;
    const connectorEnd = distance - 60;

    if (connectorEnd > connectorStart) {
      const connector = new Graphics()
        .moveTo(center.x + unitX * connectorStart, center.y + unitY * connectorStart)
        .lineTo(center.x + unitX * connectorEnd, center.y + unitY * connectorEnd)
        .stroke({ color: department.accent, alpha: 0.55, width: 3 });
      root.addChild(connector);
    }

    const marker = new Graphics()
      .circle(0, 0, 12)
      .fill(0xffffff)
      .circle(0, 0, 7)
      .fill(department.accent)
      .circle(0, 0, 12)
      .stroke({ color: 0xb9c8ce, width: 2 });
    marker.position.set(markerX, markerY);
    root.addChild(marker);
  }
}
