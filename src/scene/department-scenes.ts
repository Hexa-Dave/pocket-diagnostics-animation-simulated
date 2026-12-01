import { Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { getNodeConfig, type NodeDefinition } from '../nodes/node-config';

const DEPARTMENT_IDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
const DEPARTMENT_BADGE_RADIUS = 60;

export function createDepartmentNodeVisual(
  node: NodeDefinition,
  assetAvailable: boolean
): {
  container: Container;
  art: Container;
  badge: Graphics;
  setStatus: (status: string) => void;
} {
  const container = new Container();
  const isDepartmentNode = DEPARTMENT_IDS.includes(node.id);
  const badge = new Graphics()
    .circle(0, 5, 61)
    .fill({ color: 0x657b86, alpha: 0.14 })
    .circle(0, 0, DEPARTMENT_BADGE_RADIUS)
    .fill({ color: node.accent, alpha: 0.78 })
    .circle(0, 0, 52)
    .fill(0xffffff)
    .circle(0, 0, 47)
    .stroke({ color: 0xe7edef, width: 1.5 });
  badge.position.set(node.position.x, node.position.y - 7);

  const art = new Container();
  art.position.set(node.position.x, node.position.y - 7);

  if (assetAvailable && node.asset) {
    const sprite = Sprite.from(node.asset);
    sprite.anchor.set(0.5);
    const scale = node.artWidth
      ? node.artWidth / sprite.texture.width
      : Math.min((node.width - 18) / sprite.texture.width, (node.height - 44) / sprite.texture.height);
    sprite.scale.set(scale);
    art.addChild(sprite);
  } else {
    drawPlaceholderWorkstation(art, node.accent, !isDepartmentNode);
  }
  const label = new Text({
    text: node.displayName,
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 15,
      fill: 0x263e48,
      fontWeight: '800',
      align: 'center',
      lineHeight: 17,
      wordWrap: true,
      wordWrapWidth: Math.min(node.width - 18, 160)
    })
  });
  label.anchor.set(0.5);
  const statusBadge = new Graphics();
  const status = new Text({
    text: 'Waiting',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 10,
      fill: 0xffffff,
      fontWeight: '700',
      align: 'center'
    })
  });
  status.anchor.set(0.5);

  let departmentDirection: { x: number; y: number } | undefined;
  if (isDepartmentNode) {
    const engine = getNodeConfig('central_engine');
    if (!engine) {
      throw new Error('Missing visual configuration for node "central_engine"');
    }

    const dx = node.position.x - engine.position.x;
    const dy = node.position.y - engine.position.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) {
      throw new Error(`Department node "${node.id}" overlaps the central engine`);
    }
    departmentDirection = { x: dx / distance, y: dy / distance };
  } else {
    label.position.set(node.position.x, node.position.y + node.height / 2 + 15);
  }

  const setStatus = (value: string): void => {
    status.text = value;
    const normalizedStatus = value.toLowerCase();
    const color = normalizedStatus.includes('completed')
      ? 0x56a87f
      : normalizedStatus.includes('progress') || normalizedStatus.includes('evaluating')
        ? 0xd39537
        : normalizedStatus.includes('blocked')
          ? 0xc65353
          : 0x7d8d94;
    const width = Math.max(56, status.width + 18);
    statusBadge.clear()
      .roundRect(-width / 2, -10, width, 20, 10)
      .fill(color);
    if (departmentDirection) {
      const groupWidth = Math.max(label.width, width);
      const groupHeight = label.height + 26;
      const support = Math.abs(departmentDirection.x) * groupWidth / 2
        + Math.abs(departmentDirection.y) * groupHeight / 2;
      const groupRadius = DEPARTMENT_BADGE_RADIUS + 12 + support;
      const centerX = node.position.x + departmentDirection.x * groupRadius;
      const centerY = node.position.y + departmentDirection.y * groupRadius;
      label.position.set(centerX, centerY - 13);
      statusBadge.position.set(centerX, centerY + label.height / 2 + 3);
      status.position.copyFrom(statusBadge.position);
    } else {
      const statusY = label.position.y + label.height / 2 + 13;
      statusBadge.position.set(label.position.x, statusY);
      status.position.copyFrom(statusBadge.position);
    }
  };

  container.addChild(badge, art, label, statusBadge, status);
  setStatus('Waiting');
  return { container, art, badge, setStatus };
}

function drawPlaceholderWorkstation(container: Container, accent: string, showLabel = true): void {
  const art = new Graphics();
  art.roundRect(-42, 4, 84, 8, 3).fill({ color: 0x9bb7bd, alpha: 0.95 });
  art.rect(-34, 12, 5, 15).fill({ color: 0x718c94 });
  art.rect(29, 12, 5, 15).fill({ color: 0x718c94 });
  art.roundRect(-18, -31, 39, 29, 3).fill({ color: 0xd8e7e7 });
  art.roundRect(-14, -27, 31, 20, 2).fill({ color: 0x174d5b });
  art.circle(-3, -18, 5).fill({ color: accent });
  art.rect(-5, -12, 4, 9).fill({ color: accent });
  art.circle(31, -25, 6).fill({ color: 0xe9bb91 });
  art.roundRect(24, -18, 14, 21, 5).fill({ color: 0x59a6b0 });
  art.moveTo(27, 2).lineTo(24, 11).stroke({ color: 0x254751, width: 4 });
  art.moveTo(35, 2).lineTo(38, 11).stroke({ color: 0x254751, width: 4 });
  container.addChild(art);

  if (showLabel) {
    const placeholderLabel = new Text({
      text: 'VECTOR ART PLACEHOLDER',
      style: new TextStyle({
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: 8,
        fill: 0x9fc9d3,
        fontWeight: '700',
        align: 'center',
        letterSpacing: 0.4
      })
    });
    placeholderLabel.anchor.set(0.5);
    placeholderLabel.position.set(0, 40);
    container.addChild(placeholderLabel);
  }
}
