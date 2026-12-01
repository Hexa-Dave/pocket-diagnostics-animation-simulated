import { GuidesPage, type CustomerReplyHandler } from './guides-page';
import { PhonePageRouter } from './phone-page-router';
import { createPhoneSystemStatusBar } from './phone-chrome';
import type { CustomerInput } from '../../nodes/symptom-workflows';

export type { CustomerReplyHandler } from './guides-page';

export class CustomerConversationPanel {
  public readonly element: HTMLElement;
  public readonly titleRail: HTMLElement;

  private readonly pages: PhonePageRouter;
  private readonly conversationPage: GuidesPage;
  private readonly sidePageTitle: HTMLElement;

  public constructor(
    parent: HTMLElement,
    private readonly onStartDemo: (input: CustomerInput) => void,
    private readonly onNewCase: () => void
  ) {
    this.element = document.createElement('section');
    this.element.className = 'conversation-controls';
    this.element.setAttribute('aria-label', 'Pocket Diagnostics phone simulator');

    this.conversationPage = new GuidesPage(this.handleNewCase);
    this.titleRail = document.createElement('aside');
    this.titleRail.className = 'screen-side-title';
    this.titleRail.setAttribute('aria-label', 'Pocket Diagnostics · Appliances');
    const titleContent = document.createElement('div');
    titleContent.className = 'screen-side-title-content';
    const brandName = document.createElement('span');
    brandName.textContent = 'POCKET DIAGNOSTICS SIMULATION';
    this.sidePageTitle = document.createElement('strong');
    this.sidePageTitle.textContent = 'Appliances';
    titleContent.append(brandName, this.sidePageTitle);
    this.titleRail.appendChild(titleContent);
    this.pages = new PhonePageRouter(
      this.conversationPage.element,
      this.handleStartGuidedDiagnosis,
      this.handleOpenTechnicianGuidance,
      this.sidePageTitle,
      this.titleRail
    );
    this.element.append(createPhoneSystemStatusBar(), this.pages.element);
    parent.append(this.titleRail, this.element);
  }

  public clear(): void {
    this.conversationPage.clear();
    this.showConversation();
  }

  public showInput(): void {
    this.conversationPage.hide();
    this.pages.show('appliances');
  }

  public ask(
    question: string,
    choices: readonly string[] | undefined,
    replyHandler: CustomerReplyHandler
  ): void {
    this.showConversation();
    this.conversationPage.ask(question, choices, replyHandler);
  }

  public note(speaker: string, text: string): void {
    this.showConversation();
    this.conversationPage.note(speaker, text);
  }

  public showSafetyAdvance(): void {
    this.conversationPage.showSafetyAdvance();
  }

  public showNewCase(): void {
    this.conversationPage.showNewCase();
  }

  public showTechnicianOutcome(message: string): void {
    this.showConversation();
    this.conversationPage.showTechnicianOutcome(message);
  }

  public showResolvedOutcome(message: string): void {
    this.showConversation();
    this.conversationPage.showResolvedOutcome(message);
  }

  private showConversation(): void {
    this.pages.show('guides');
    this.conversationPage.show();
  }

  private readonly handleStartGuidedDiagnosis = (input: CustomerInput): void => {
    this.conversationPage.clear();
    this.showConversation();
    this.onStartDemo(input);
  };

  private readonly handleOpenTechnicianGuidance = (): void => {
    this.conversationPage.clear();
    this.showTechnicianOutcome(
      'For complex or safety-sensitive appliance problems, contact the manufacturer’s authorized service provider or a qualified appliance technician. This simulator cannot assess the appliance or dispatch service.'
    );
  };

  private readonly handleNewCase = (): void => {
    this.conversationPage.clear();
    this.pages.resetForNewCase();
    this.onNewCase();
  };
}
