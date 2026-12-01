import { Application, Assets, Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { gsap } from 'gsap';
import type { BlockReason, DiagnosticOutcome, NodeId } from '../integration/animation-events';
import { NODE_DEFINITIONS, getNodeConfig } from '../nodes/node-config';
import { createBackground } from './background';
import { createCentralEngineScene } from './central-engine-scene';
import { createDepartmentNodeVisual } from './department-scenes';
import { createOutcomeBanner } from './outcome-scenes';

const SCENE_WIDTH = 1750;
const SCENE_HEIGHT = 900;
const PHONE_SCREEN_X = 1274;
const PHONE_SCREEN_WIDTH = 474;
const PHONE_SCREEN_TOP = 6;
const PHONE_SCREEN_HEIGHT = 1045;
const PHONE_TITLE_HEIGHT_RATIO = 0.7;
const CONVERSATION_ART_POSITION = { x: 1120, y: 447.5 };
const VISUAL_NODE_IDS: NodeId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
const ENGINE_POSITION = { x: 610, y: 460 };
const OUTCOME_CENTER_X = 1130;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class PocketDiagnosticsStage {
  public readonly app: Application;
  public root!: Container;
  public readonly ready: Promise<void>;

  private readonly nodeVisuals = new Map<NodeId, ReturnType<typeof createDepartmentNodeVisual>>();
  private readonly signalLayer = new Container();
  private readonly activeSignals: Graphics[] = [];
  private readonly loadedAssets = new Set<string>();
  private readonly currentStatus = new Text({
    text: 'Waiting for case input',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 14,
      fill: 0xbfe5eb,
      fontWeight: '700'
    })
  });
  private readonly caseLabel = new Text({
    text: 'SIMULATED CASE',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 13,
      fill: 0x7ce5f0,
      fontWeight: '800',
      letterSpacing: 0.6
    })
  });
  private readonly guidanceText = new Text({
    text: 'Waiting for the next message from the host application.',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 20,
      fill: 0xf3fbff,
      fontWeight: '700',
      wordWrap: true,
      wordWrapWidth: 290,
      breakWords: true
    })
  });
  private readonly customerResponse = new Text({
    text: 'Customer response will appear here.',
    style: new TextStyle({
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: 15,
      fill: 0xb9d7de,
      fontWeight: '500',
      wordWrap: true,
      wordWrapWidth: 290,
      breakWords: true
    })
  });
  private outcomeBanner!: ReturnType<typeof createOutcomeBanner>;
  private resizeObserver: ResizeObserver | undefined;
  private destroyed = false;
  private pixiInitialized = false;

  public constructor(
    private readonly host: HTMLElement,
    private readonly conversationOverlay?: HTMLElement,
    private readonly sideTitleOverlay?: HTMLElement
  ) {
    this.app = new Application();
    this.ready = this.initialize();
  }

  private async initialize(): Promise<void> {
    await this.app.init({
      width: this.host.clientWidth || SCENE_WIDTH,
      height: this.host.clientHeight || SCENE_HEIGHT,
      antialias: true,
      backgroundAlpha: 0,
      resizeTo: this.host
    });
    this.pixiInitialized = true;

    if (this.destroyed) {
      this.app.destroy(true, { children: true, texture: false });
      return;
    }
    this.host.appendChild(this.app.canvas);

    const assetPaths = [...new Set(
      NODE_DEFINITIONS.flatMap((node) => node.asset ? [node.asset] : [])
    )];
    await Promise.all(assetPaths.map(async (assetPath) => {
      try {
        await Assets.load(assetPath);
        this.loadedAssets.add(assetPath);
      } catch (error) {
        console.error(`Unable to load workstation asset "${assetPath}"`, error);
      }
    }));

    const centralEngineConfig = getNodeConfig('central_engine');
    if (!centralEngineConfig) {
      throw new Error('Missing visual configuration for node "central_engine"');
    }
    const departmentConfigs = VISUAL_NODE_IDS.map((nodeId) => {
      const config = getNodeConfig(nodeId);
      if (!config) {
        throw new Error(`Missing visual configuration for node "${nodeId}"`);
      }
      return config;
    });

    this.root = new Container();
    this.app.stage.addChild(this.root);
    createBackground(this.root, centralEngineConfig.position, departmentConfigs);
    createCentralEngineScene(
      this.root,
      centralEngineConfig,
      centralEngineConfig.asset !== null && this.loadedAssets.has(centralEngineConfig.asset)
    );

    for (const config of departmentConfigs) {
      const view = createDepartmentNodeVisual(
        config,
        config.asset !== null && this.loadedAssets.has(config.asset)
      );
      this.nodeVisuals.set(config.id, view);
      this.root.addChild(view.container);
    }

    this.createConversationPanel();
    this.outcomeBanner = createOutcomeBanner();
    this.root.addChild(this.outcomeBanner.container);
    this.app.stage.eventMode = 'passive';

    this.resizeObserver = new ResizeObserver(() => this.resizeToHost());
    this.resizeObserver.observe(this.host);
    this.resizeToHost();
    this.reset();
  }

  public resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
    this.fitScene(width, height);
  }

  public reset(): void {
    if (!this.root) {
      return;
    }

    this.currentStatus.text = 'Waiting for case input';
    this.caseLabel.text = 'SIMULATED CASE';
    this.guidanceText.text = 'Waiting for the next message from the host application.';
    this.customerResponse.text = 'Customer response will appear here.';
    this.customerResponse.position.y = Math.max(
      245,
      this.guidanceText.position.y + this.guidanceText.height + 8
    );
    for (const [nodeId, view] of this.nodeVisuals) {
      gsap.killTweensOf(view.art.scale);
      gsap.killTweensOf(view.badge.scale);
      view.art.alpha = 0.88;
      view.art.scale.set(1);
      view.badge.scale.set(1);
      this.setNodeStatus(nodeId, 'Waiting');
    }

    this.outcomeBanner.container.visible = false;
    this.clearSignals();
  }

  public setCaseLabel(caseId: string): void {
    this.caseLabel.text = `SIMULATED CASE · ${caseId}`;
  }

  public showActivity(text: string): void {
    this.currentStatus.text = text;
  }

  public updateCustomerSummary(summary: string): void {
    const input = this.nodeVisuals.get('customer_input');
    if (input && summary) {
      this.setNodeStatus('customer_input', summary.length > 28 ? `${summary.slice(0, 25)}...` : summary);
    }
  }

  public activateNode(nodeId: NodeId): void {
    const view = this.nodeVisuals.get(nodeId);
    if (!view) {
      return;
    }

    view.art.alpha = 1;
    this.setNodeStatus(nodeId, 'In progress');
    gsap.killTweensOf(view.art.scale);
    gsap.killTweensOf(view.badge.scale);
    view.art.scale.set(1);
    view.badge.scale.set(1);
    if (!REDUCED_MOTION) {
      gsap.to(view.art.scale, {
        x: 1.07,
        y: 1.07,
        duration: 0.65,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
      gsap.to(view.badge.scale, {
        x: 1.035,
        y: 1.035,
        duration: 0.65,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
    }
  }

  public updateNodeProgress(nodeId: NodeId, progress: number): void {
    const view = this.nodeVisuals.get(nodeId);
    if (!view) {
      return;
    }

    this.setNodeStatus(nodeId, `In progress · ${Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%`);
  }

  public completeNode(nodeId: NodeId, summary: string): void {
    const view = this.nodeVisuals.get(nodeId);
    if (!view) {
      return;
    }

    gsap.killTweensOf(view.art.scale);
    gsap.killTweensOf(view.badge.scale);
    view.art.scale.set(1);
    view.badge.scale.set(1);
    this.setNodeStatus(nodeId, 'Completed');
    this.currentStatus.text = `${getNodeConfig(nodeId)?.displayName ?? nodeId} completed: ${summary}`;
  }

  public blockNode(nodeId: NodeId, reason: BlockReason): void {
    const view = this.nodeVisuals.get(nodeId);
    const config = getNodeConfig(nodeId);
    if (!view || !config) {
      return;
    }

    gsap.killTweensOf(view.art.scale);
    gsap.killTweensOf(view.badge.scale);
    view.art.scale.set(1);
    view.badge.scale.set(1);
    view.art.alpha = 1;
    this.setNodeStatus(nodeId, `Blocked · ${reason}`);
    if (!REDUCED_MOTION) {
      gsap.to(view.art.scale, {
        x: 1.06,
        y: 1.06,
        duration: 0.3,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          view.art.scale.set(1);
          view.badge.scale.set(1);
        }
      });
      gsap.to(view.badge.scale, {
        x: 1.025,
        y: 1.025,
        duration: 0.3,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: 3,
        onComplete: () => view.badge.scale.set(1)
      });
    }
    this.currentStatus.text = `Blocked: ${reason}`;
  }

  public flashFindings(nodeIds: NodeId[]): void {
    for (const nodeId of nodeIds) {
      const view = this.nodeVisuals.get(nodeId);
      if (view) {
        this.createSignal(view.art.x, view.art.y, ENGINE_POSITION.x, ENGINE_POSITION.y, 0x7ae2ff);
      }
    }
    this.currentStatus.text = 'Selected findings sent to the engine';
  }

  public startEngineSynthesis(): void {
    this.currentStatus.text = 'Engine synthesising supplied findings';
  }

  public finishEngineSynthesis(): void {
    this.currentStatus.text = 'Engine synthesis complete';
  }

  public sendCustomerInputToEngine(onComplete: () => void): void {
    this.createArrowSignal(
      CONVERSATION_ART_POSITION.x,
      CONVERSATION_ART_POSITION.y,
      ENGINE_POSITION.x,
      ENGINE_POSITION.y,
      0x7ae2ff,
      onComplete
    );
  }

  public showGuidance(text: string, messageId: string): void {
    this.guidanceText.text = text;
    this.customerResponse.position.y = Math.max(
      245,
      this.guidanceText.position.y + this.guidanceText.height + 8
    );
    this.currentStatus.text = `Guidance message ${messageId}`;
    this.createArrowSignal(
      ENGINE_POSITION.x,
      ENGINE_POSITION.y,
      CONVERSATION_ART_POSITION.x,
      CONVERSATION_ART_POSITION.y,
      0x7ae2ff
    );
    gsap.fromTo(this.guidanceText.scale, { x: 0.97, y: 0.97 }, { x: 1, y: 1, duration: 0.25, ease: 'power1.out' });
  }

  public showCustomerResponse(text: string): void {
    this.customerResponse.text = text;
  }

  public routeCustomerReply(nodeId: NodeId, onComplete: () => void): void {
    const target = this.nodeVisuals.get(nodeId);
    if (!target) {
      onComplete();
      return;
    }

    this.createArrowSignal(
      CONVERSATION_ART_POSITION.x,
      CONVERSATION_ART_POSITION.y,
      ENGINE_POSITION.x,
      ENGINE_POSITION.y,
      0x7ae2ff,
      () => this.createSignal(
        ENGINE_POSITION.x,
        ENGINE_POSITION.y,
        target.art.x,
        target.art.y,
        0x7ae2ff,
        onComplete
      )
    );
  }

  public startReevaluation(nodeIds: NodeId[]): void {
    this.currentStatus.text = 'Re-evaluating selected checks';
    for (const nodeId of nodeIds) {
      const view = this.nodeVisuals.get(nodeId);
      if (view) {
        this.setNodeStatus(nodeId, 'Re-evaluating');
        gsap.killTweensOf(view.art.scale);
        gsap.killTweensOf(view.badge.scale);
        view.art.scale.set(1);
        view.badge.scale.set(1);
        if (!REDUCED_MOTION) {
          gsap.to(view.art.scale, {
            x: 1.07,
            y: 1.07,
            duration: 0.65,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1
          });
          gsap.to(view.badge.scale, {
            x: 1.035,
            y: 1.035,
            duration: 0.65,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1
          });
        }
      }
    }
  }

  public setOutcome(outcome: DiagnosticOutcome, message: string): void {
    if (outcome === 'contact_technician') {
      this.outcomeBanner.container.visible = false;
      this.currentStatus.text = 'Session ended';
      return;
    }

    this.outcomeBanner.container.visible = true;
    this.outcomeBanner.icon.clear();
    this.outcomeBanner.icon.visible = true;
    this.outcomeBanner.title.anchor.set(0.5, 0);
    this.outcomeBanner.body.anchor.set(0.5, 0);
    this.outcomeBanner.body.style.fontSize = 14;
    this.outcomeBanner.body.style.wordWrapWidth = 180;

    switch (outcome) {
      case 'resolved':
        this.outcomeBanner.icon.circle(0, 0, 20).fill(0x55c8a5);
        this.outcomeBanner.icon.moveTo(-9, 0).lineTo(-2, 7).lineTo(11, -8).stroke({ color: 0x073a36, width: 4 });
        this.outcomeBanner.title.text = 'Resolved / permitted';
        break;
      case 'contact_provider':
        this.outcomeBanner.icon.poly([-20, 17, 0, -19, 20, 17]).fill(0xffc35c);
        this.outcomeBanner.icon.moveTo(0, -8).lineTo(0, 5).stroke({ color: 0x543a08, width: 3 });
        this.outcomeBanner.icon.circle(0, 11, 1.8).fill(0x543a08);
        this.outcomeBanner.title.text = 'Contact provider';
        break;
    }

    this.outcomeBanner.body.text = message;
    const cardCenterX = OUTCOME_CENTER_X;
    const cardWidth = 250;
    const cardTop = 350;
    const cardPadding = 18;
    const iconY = cardTop + 35;
    this.outcomeBanner.icon.position.set(cardCenterX, iconY);
    this.outcomeBanner.title.position.set(cardCenterX, cardTop + 60);
    this.outcomeBanner.body.position.set(
      cardCenterX,
      this.outcomeBanner.title.position.y + this.outcomeBanner.title.height + 10
    );
    const cardHeight = this.outcomeBanner.body.position.y
      + this.outcomeBanner.body.height
      + cardPadding
      - cardTop;
    this.outcomeBanner.panel.position.set(cardCenterX, cardTop);
    this.outcomeBanner.panel.clear()
      .roundRect(-cardWidth / 2, 0, cardWidth, cardHeight, 16)
      .fill({ color: 0x0b3340, alpha: 0.96 })
      .roundRect(-cardWidth / 2, 0, cardWidth, cardHeight, 16)
      .stroke({ color: 0x78cad6, alpha: 0.8, width: 2 });
    this.currentStatus.text = 'Session ended';
  }

  public endSession(): void {
    this.currentStatus.text = 'Session ended';
    for (const view of this.nodeVisuals.values()) {
      gsap.killTweensOf(view.art.scale);
      gsap.killTweensOf(view.badge.scale);
      view.art.scale.set(1);
      view.badge.scale.set(1);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.clearSignals();
    for (const view of this.nodeVisuals.values()) {
      gsap.killTweensOf(view.art.scale);
      gsap.killTweensOf(view.badge.scale);
    }
    gsap.killTweensOf(this.guidanceText.scale);
    if (this.root) {
      gsap.killTweensOf(this.root);
    }
    if (this.pixiInitialized) {
      this.app.destroy(true, { children: true, texture: false });
    }
  }

  private createConversationPanel(): void {
    const conversationAsset = getNodeConfig('conversation')?.asset;
    if (conversationAsset && this.loadedAssets.has(conversationAsset)) {
      const conversationNode = getNodeConfig('conversation');
      const artwork = Sprite.from(conversationAsset);
      artwork.anchor.set(0.5);
      if (conversationNode) {
        const scale = Math.min(
          (conversationNode.width - 4) / artwork.texture.width,
          (conversationNode.height - 44) / artwork.texture.height
        );
        artwork.scale.set(scale);
      }
      artwork.position.set(CONVERSATION_ART_POSITION.x, CONVERSATION_ART_POSITION.y);
      this.root.addChild(artwork);
    }

    this.caseLabel.visible = false;
    this.currentStatus.visible = false;
    this.guidanceText.visible = false;
    this.customerResponse.visible = false;
  }

  private createSignal(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    color: number,
    onComplete?: () => void
  ): void {
    const pulse = new Graphics().circle(0, 0, 7).fill(color);
    this.animateSignal(pulse, fromX, fromY, toX, toY, onComplete);
  }

  private createArrowSignal(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    color: number,
    onComplete?: () => void
  ): void {
    const arrow = new Graphics()
      .moveTo(-30, -18)
      .lineTo(0, 0)
      .lineTo(-30, 18)
      .moveTo(-30, -18)
      .lineTo(-30, 18)
      .stroke({ color, alpha: 0.45, width: 12 })
      .moveTo(-30, -18)
      .lineTo(0, 0)
      .lineTo(-30, 18)
      .moveTo(-30, -18)
      .lineTo(-30, 18)
      .stroke({ color, width: 6 });
    const rotation = Math.atan2(toY - fromY, toX - fromX);
    this.animateSignal(arrow, fromX, fromY, toX, toY, onComplete, rotation, 2, 2.6, 0.4);
  }

  private animateSignal(
    signal: Graphics,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    onComplete?: () => void,
    rotation?: number,
    scaleTo = 1,
    duration = 1.25,
    endAlpha = 0.2
  ): void {
    this.signalLayer.addChild(signal);
    this.root.addChild(this.signalLayer);
    this.activeSignals.push(signal);
    if (scaleTo !== 1) {
      gsap.fromTo(
        signal.scale,
        { x: 1, y: 1 },
        { x: scaleTo, y: scaleTo, duration, ease: 'power1.inOut' }
      );
    }
    gsap.fromTo(
      signal,
      { x: fromX, y: fromY, alpha: 1, ...(rotation === undefined ? {} : { rotation }) },
      {
        x: toX,
        y: toY,
        alpha: endAlpha,
        duration,
        ease: 'power1.inOut',
        onComplete: () => {
          this.signalLayer.removeChild(signal);
          signal.destroy();
          const index = this.activeSignals.indexOf(signal);
          if (index >= 0) {
            this.activeSignals.splice(index, 1);
          }
          onComplete?.();
        }
      }
    );
  }

  private clearSignals(): void {
    for (const signal of this.activeSignals) {
      gsap.killTweensOf(signal);
      gsap.killTweensOf(signal.scale);
      signal.destroy();
    }
    this.activeSignals.length = 0;
    this.signalLayer.removeChildren();
  }

  private setNodeStatus(nodeId: NodeId, status: string): void {
    const view = this.nodeVisuals.get(nodeId);
    if (view) {
      view.setStatus(status);
    }
  }

  private resizeToHost(): void {
    this.fitScene(this.host.clientWidth, this.host.clientHeight);
  }

  private fitScene(width: number, height: number): void {
    if (!this.root || width <= 0 || height <= 0) {
      return;
    }
    const scale = Math.min(
      width / SCENE_WIDTH,
      height / SCENE_HEIGHT,
      Math.max(0, (height - PHONE_SCREEN_TOP * 2) / PHONE_SCREEN_HEIGHT)
    );
    const phoneFontScale = Math.max(scale, 0.7);
    this.root.scale.set(scale);
    this.root.position.set((width - SCENE_WIDTH * scale) / 2, (height - SCENE_HEIGHT * scale) / 2);
    if (this.conversationOverlay) {
      this.conversationOverlay.style.left = `${this.root.position.x + PHONE_SCREEN_X * scale}px`;
      this.conversationOverlay.style.top = `${PHONE_SCREEN_TOP}px`;
      this.conversationOverlay.style.transform = `scale(${scale})`;
      this.conversationOverlay.style.setProperty('--conversation-font-13', `${13 / phoneFontScale}px`);
      this.conversationOverlay.style.setProperty('--conversation-font-12', `${12 / phoneFontScale}px`);
      this.conversationOverlay.style.setProperty('--conversation-font-11', `${11 / phoneFontScale}px`);
    }
    if (this.sideTitleOverlay) {
      const titleHeight = PHONE_SCREEN_HEIGHT * PHONE_TITLE_HEIGHT_RATIO;
      const phoneRight = this.root.position.x + (PHONE_SCREEN_X + PHONE_SCREEN_WIDTH) * scale;
      this.sideTitleOverlay.style.left = `${width - phoneRight}px`;
      this.sideTitleOverlay.style.top =
        `${PHONE_SCREEN_TOP + (PHONE_SCREEN_HEIGHT - titleHeight) * scale / 2}px`;
      this.sideTitleOverlay.style.transform = `scale(${scale})`;
      this.sideTitleOverlay.style.setProperty('--side-title-length', `${titleHeight}px`);
    }
  }
}
