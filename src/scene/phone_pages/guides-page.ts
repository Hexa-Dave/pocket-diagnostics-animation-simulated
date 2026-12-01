import { getNodeConfig } from '../../nodes/node-config';
import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';

export type CustomerReplyHandler = (reply: string) => void;

export class GuidesPage {
  public readonly element: HTMLDivElement;

  private readonly chatScroll: HTMLDivElement;
  private readonly history: HTMLDivElement;
  private readonly choices: HTMLDivElement;
  private readonly replyForm: HTMLFormElement;
  private readonly replyInput: HTMLInputElement;
  private readonly safetyAdvanceButton: HTMLButtonElement;
  private readonly newCaseButton: HTMLButtonElement;
  private readonly technicianImagePath: string;
  private replyHandler: CustomerReplyHandler | undefined;

  public constructor(private readonly onNewCase: () => void) {
    this.element = document.createElement('div');
    this.element.className = 'phone-page phone-guide-page phone-conversation-screen';
    this.element.setAttribute('aria-label', 'Repair guide conversation');
    this.element.appendChild(createPhoneHeader('Repair Guide'));
    this.element.insertAdjacentHTML('beforeend', `
      <div class="guide-chat-scroll" data-page-scroll role="region" aria-label="Customer conversation" tabindex="0">
        <div class="conversation-history guide-history" aria-live="polite"></div>
        <div class="conversation-choices guide-choices"></div>
        <form class="conversation-reply-form guide-reply-form" hidden>
          <input type="text" name="customer-reply" autocomplete="off" aria-label="Your response" placeholder="Type a reply">
          <button type="submit" aria-label="Send reply">SEND</button>
        </form>
      </div>
      <button type="button" class="guide-new-case" hidden>Start a new case</button>
      <button type="button" class="guide-safety-advance" data-open-technician-guidance hidden>
        View technician contact guidance <span aria-hidden="true">→</span>
      </button>
    `);
    this.chatScroll = this.requireElement<HTMLDivElement>('.guide-chat-scroll');
    this.history = this.requireElement<HTMLDivElement>('.guide-history');
    this.choices = this.requireElement<HTMLDivElement>('.guide-choices');
    this.replyForm = this.requireElement<HTMLFormElement>('.guide-reply-form');
    this.replyInput = this.requireElement<HTMLInputElement>('.guide-reply-form input');
    this.safetyAdvanceButton = this.requireElement<HTMLButtonElement>('.guide-safety-advance');
    this.newCaseButton = this.requireElement<HTMLButtonElement>('.guide-new-case');

    const technicianAsset = getNodeConfig('outcome_technician')?.asset;
    if (!technicianAsset) {
      throw new Error('Technician outcome illustration is not configured');
    }
    this.technicianImagePath = technicianAsset;

    this.newCaseButton.addEventListener('click', this.onNewCase);
    this.replyForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const reply = this.replyInput.value.trim();
      if (reply) {
        this.submitReply(reply);
      }
    });

    this.appendMessage(
      'Repair Assistant',
      'Choose a registered appliance, report its symptoms in Diagnostics, and review the Scan match before continuing here.'
    );
    this.element.appendChild(createPhoneNavigation('guides'));
  }

  public clear(): void {
    this.replyHandler = undefined;
    this.history.replaceChildren();
    this.choices.replaceChildren();
    this.replyForm.hidden = true;
    this.replyInput.value = '';
    this.safetyAdvanceButton.hidden = true;
    this.newCaseButton.hidden = true;
  }

  public show(): void {
    this.element.hidden = false;
  }

  public hide(): void {
    this.element.hidden = true;
  }

  public showSafetyAdvance(): void {
    this.safetyAdvanceButton.hidden = false;
  }

  public showNewCase(): void {
    this.newCaseButton.hidden = false;
  }

  public ask(
    question: string,
    choices: readonly string[] | undefined,
    replyHandler: CustomerReplyHandler
  ): void {
    this.show();
    this.newCaseButton.hidden = true;
    this.appendMessage('Repair Assistant', question);
    this.replyHandler = replyHandler;
    this.choices.replaceChildren();
    this.replyForm.hidden = choices !== undefined;
    this.replyInput.value = '';

    for (const choice of choices ?? []) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'guide-choice';
      button.textContent = choice;
      button.addEventListener('click', () => this.submitReply(choice), { once: true });
      this.choices.appendChild(button);
    }

    if (choices === undefined) {
      this.replyInput.focus();
    }
  }

  public note(speaker: string, text: string): void {
    this.show();
    this.appendMessage(speaker, text);
  }

  public showTechnicianOutcome(message: string): void {
    this.show();
    const outcome = document.createElement('article');
    outcome.className = 'guide-technician-outcome';
    outcome.setAttribute('role', 'status');

    const image = document.createElement('img');
    image.src = this.technicianImagePath;
    image.alt = 'Illustration of repair technicians';

    const content = document.createElement('div');
    content.className = 'guide-technician-copy';

    const title = document.createElement('strong');
    title.textContent = 'Contact a qualified technician';

    const detail = document.createElement('p');
    detail.textContent = message;

    const note = document.createElement('small');
    note.textContent = 'Technician dispatch is not connected in this preview.';

    content.append(title, detail, note);
    outcome.append(image, content);
    this.history.appendChild(outcome);
    this.scrollToLatest();
  }

  public showResolvedOutcome(message: string): void {
    this.show();
    const outcome = document.createElement('article');
    outcome.className = 'guide-resolved-outcome';
    outcome.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.className = 'guide-resolved-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✓';

    const content = document.createElement('div');
    content.className = 'guide-resolved-copy';

    const title = document.createElement('strong');
    title.textContent = 'Reported as resolved';

    const detail = document.createElement('p');
    detail.textContent = message;

    const note = document.createElement('small');
    note.textContent = 'This is based on your report; the simulator cannot verify the cause or confirm a repair.';

    content.append(title, detail, note);
    outcome.append(icon, content);
    this.history.appendChild(outcome);
    this.scrollToLatest();
  }

  private requireElement<T extends HTMLElement>(selector: string): T {
    const element = this.element.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Repair guide element "${selector}" was not found`);
    }
    return element;
  }

  private submitReply(reply: string): void {
    const handler = this.replyHandler;
    if (!handler) {
      return;
    }

    this.replyHandler = undefined;
    this.choices.replaceChildren();
    this.replyForm.hidden = true;
    this.replyInput.value = '';
    this.appendMessage('Customer', reply);
    handler(reply);
  }

  private appendMessage(speaker: string, text: string): void {
    const message = document.createElement('article');
    const isCustomer = speaker === 'Customer';
    message.className = `guide-message ${isCustomer ? 'guide-message-customer' : 'guide-message-assistant'}`;

    const avatar = document.createElement('span');
    avatar.className = 'guide-message-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = isCustomer ? 'A' : 'R';

    const bubble = document.createElement('div');
    bubble.className = 'guide-message-bubble';

    const label = document.createElement('small');
    label.textContent = isCustomer ? 'YOU' : speaker.toUpperCase();

    const body = document.createElement('p');
    body.textContent = text;

    bubble.append(label, body);
    message.append(avatar, bubble);
    this.history.appendChild(message);
    this.scrollToLatest();
  }

  private scrollToLatest(): void {
    window.requestAnimationFrame(() => {
      this.chatScroll.scrollTop = this.chatScroll.scrollHeight;
    });
  }
}
