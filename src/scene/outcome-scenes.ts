import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export function createOutcomeBanner(): {
  container: Container;
  panel: Graphics;
  icon: Graphics;
  title: Text;
  body: Text;
} {
  const container = new Container();
  const panel = new Graphics()
    .roundRect(-105, -75, 210, 150, 16)
    .fill({ color: 0x0b3340, alpha: 0.96 })
    .roundRect(-105, -75, 210, 150, 16)
    .stroke({ color: 0x78cad6, alpha: 0.8, width: 2 });
  panel.position.set(1130, 475);
  container.addChild(panel);

  const icon = new Graphics();
  icon.position.set(1130, 425);
  container.addChild(icon);

  const title = new Text({
    text: 'Session outcome',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 17,
      fill: 0xf0fbff,
      fontWeight: '800',
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 188
    })
  });
  title.anchor.set(0.5);
  title.position.set(1130, 470);
  container.addChild(title);

  const body = new Text({
    text: 'No terminal outcome yet',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 14,
      fill: 0xc3dde3,
      fontWeight: '500',
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 180
    })
  });
  body.anchor.set(0.5);
  body.position.set(1130, 515);
  container.addChild(body);

  container.visible = false;
  return { container, panel, icon, title, body };
}
