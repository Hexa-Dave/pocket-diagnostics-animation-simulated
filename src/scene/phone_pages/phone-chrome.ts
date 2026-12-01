import type { PhonePageId } from './types';

const NAV_ITEMS: ReadonlyArray<{ id: PhonePageId; label: string; icon: string }> = [
  { id: 'appliances', label: 'Appliances', icon: '▣' },
  { id: 'diagnostics', label: 'Diag', icon: '⌕' },
  { id: 'scan', label: 'Scan', icon: '▦' },
  { id: 'guides', label: 'Guides', icon: '▤' },
  { id: 'safety', label: 'Safety', icon: '◇' }
];

export function createPhoneSystemStatusBar(): HTMLElement {
  const statusBar = document.createElement('div');
  statusBar.className = 'phone-system-status';
  statusBar.setAttribute('aria-label', 'Phone status');

  const time = document.createElement('time');
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(now);

  const indicators = document.createElement('div');
  indicators.className = 'phone-system-indicators';
  indicators.setAttribute('aria-label', 'Network and battery indicators');

  const signal = document.createElement('span');
  signal.className = 'phone-system-signal';
  signal.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 4; index += 1) {
    signal.appendChild(document.createElement('i'));
  }

  const wifi = document.createElement('span');
  wifi.className = 'phone-system-wifi';
  wifi.setAttribute('aria-hidden', 'true');

  const battery = document.createElement('span');
  battery.className = 'phone-system-battery';
  battery.setAttribute('aria-hidden', 'true');
  battery.appendChild(document.createElement('i'));

  indicators.append(signal, wifi, battery);
  statusBar.append(time, indicators);
  return statusBar;
}

export function createPhoneHeader(
  title: string,
  backPage?: PhonePageId,
  returnToPrevious = false
): HTMLElement {
  const header = document.createElement('header');
  header.className = 'diagnostic-header';

  if (backPage || returnToPrevious) {
    const backButton = document.createElement('button');
    backButton.type = 'button';
    backButton.className = 'diagnostic-back';
    if (returnToPrevious) {
      backButton.dataset.phoneBack = 'previous';
      backButton.setAttribute('aria-label', 'Return to previous screen');
    } else if (backPage) {
      backButton.dataset.phonePage = backPage;
      backButton.setAttribute('aria-label', 'Back to appliances');
    }
    backButton.textContent = '←';
    header.appendChild(backButton);
  }

  const mark = document.createElement('div');
  mark.className = 'dashboard-brand-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = 'PD';

  const brand = document.createElement('div');
  brand.className = 'diagnostic-brand';

  const brandName = document.createElement('small');
  brandName.textContent = 'POCKET DIAGNOSTICS';

  const pageTitle = document.createElement('strong');
  pageTitle.dataset.pageHeading = '';
  pageTitle.tabIndex = -1;
  pageTitle.textContent = title;

  brand.append(brandName, pageTitle);

  const notice = document.createElement('span');
  notice.className = 'dashboard-notice';
  notice.setAttribute('aria-label', 'Notifications paused');
  notice.textContent = '!';

  const avatar = document.createElement('button');
  avatar.type = 'button';
  avatar.className = 'dashboard-avatar dashboard-avatar-button';
  avatar.dataset.phonePage = 'account';
  avatar.setAttribute('aria-label', 'Open account and service records');
  avatar.title = 'Account and service records';
  avatar.textContent = 'A';

  header.append(mark, brand, notice, avatar);
  return header;
}

export function createPhoneNavigation(activePage: PhonePageId): HTMLElement {
  const navigation = document.createElement('nav');
  navigation.className = 'dashboard-navigation';
  navigation.setAttribute('aria-label', 'Phone navigation');

  for (const item of NAV_ITEMS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `phone-nav-link${item.id === activePage ? ' active' : ''}`;
    button.dataset.phonePage = item.id;
    if (item.id === activePage) {
      button.setAttribute('aria-current', 'page');
    }

    const icon = document.createElement('i');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.icon;
    button.append(icon, document.createTextNode(item.label));
    navigation.appendChild(button);
  }

  return navigation;
}
