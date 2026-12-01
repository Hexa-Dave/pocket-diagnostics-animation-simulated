import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';
import type { PhonePageId } from './types';

export interface StatusPageOptions {
  id: PhonePageId;
  title: string;
  icon: string;
  description: string;
}

export function createStatusPage(options: StatusPageOptions): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-status-page';
  page.setAttribute('aria-label', options.title);
  page.appendChild(createPhoneHeader(options.title));

  const content = document.createElement('main');
  content.className = 'phone-status-content';
  content.innerHTML = `
    <span class="phone-status-icon" aria-hidden="true">${options.icon}</span>
    <p class="dashboard-eyebrow">PREVIEW ONLY</p>
    <h1 data-page-heading tabindex="-1">${options.title}</h1>
    <p>${options.description}</p>
    <span class="phone-status-note">This feature is not connected in this preview.</span>
  `;
  page.append(content, createPhoneNavigation(options.id));
  return page;
}
