import { getAppliances } from '../../nodes/appliance-registry';
import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';

export function createAccountPage(): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-account-page';
  page.setAttribute('aria-label', 'Account and service records');
  const header = createPhoneHeader('Account', undefined, true);
  const avatar = header.querySelector('.dashboard-avatar-button');
  if (!avatar) {
    throw new Error('Account page profile button was not created');
  }
  const activeStatus = document.createElement('span');
  activeStatus.className = 'account-active-tag';
  activeStatus.textContent = '● ACTIVE';
  header.insertBefore(activeStatus, avatar);
  page.appendChild(header);

  page.insertAdjacentHTML('beforeend', `
    <main class="account-scroll" data-page-scroll role="region" aria-label="Account details and service records" tabindex="0">
      <section class="account-profile-card" aria-label="Demo account profile">
        <div class="account-profile">
          <span class="account-profile-avatar" aria-hidden="true"><i></i></span>
          <div class="account-profile-copy">
            <div class="account-name-line">
              <h1>Alex Miller</h1>
              <span class="account-tier">PRO DIY</span>
            </div>
            <p>alex.m.technician@diagnostics.io</p>
            <div class="account-identity-line">
              <span>ID: <strong>PD-88219-EU</strong></span>
              <span class="account-verified">● DEMO VERIFIED</span>
            </div>
          </div>
        </div>
        <div class="account-metrics" aria-label="Account appliance count and sample statistics">
          <div><small>UNITS<br>REGISTERED</small><strong data-account-appliance-count>0</strong></div>
          <div><small>MANUAL LOGS</small><strong>28</strong></div>
          <div><small>REPAIRS<br>COMPLETED</small><strong>92%</strong></div>
        </div>
      </section>

      <section class="account-records-card" aria-labelledby="account-records-title">
        <div class="account-records-heading">
          <h2 id="account-records-title"><span aria-hidden="true">⊙</span> REGISTERED APPLIANCES &amp; SERVICE RECORDS</h2>
          <span class="account-saved-tag">SAVED<br>LOCALLY</span>
        </div>
        <div class="account-record-list" data-account-appliance-list></div>
      </section>

      <p class="account-local-note">Demo account · appliance registrations are stored locally; sample service notes are not synced or verified.</p>
    </main>
    <div class="account-return">
      <button type="button" class="account-return-button" data-phone-back="previous">
        <span aria-hidden="true">←</span> RETURN TO PREVIOUS SCREEN
      </button>
    </div>
  `);

  renderAccountAppliances(page);
  page.appendChild(createPhoneNavigation('account'));
  return page;
}

export function renderAccountAppliances(page: HTMLDivElement): void {
  const list = page.querySelector<HTMLElement>('[data-account-appliance-list]');
  const count = page.querySelector<HTMLElement>('[data-account-appliance-count]');
  if (!list || !count) {
    throw new Error('Account appliance list was not created');
  }

  const records = getAppliances();
  list.replaceChildren(...records.map((record) => {
    const article = document.createElement('article');
    article.className = 'account-record';

    const heading = document.createElement('div');
    heading.className = 'account-record-heading';
    const details = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = record.name;
    const metadata = document.createElement('p');
    metadata.textContent = `${record.type} · ${record.model || 'Model not provided'} · ${record.location}`;
    details.append(name, metadata);

    const badges = document.createElement('div');
    badges.className = 'account-record-badges';
    for (const text of [record.badge, 'LOCAL']) {
      const badge = document.createElement('span');
      badge.textContent = text;
      badges.appendChild(badge);
    }
    heading.append(details, badges);

    const summary = document.createElement('p');
    summary.className = 'account-record-detail';
    summary.textContent = `Status: ${record.status} · ${record.detail}`;
    article.append(heading, summary);
    return article;
  }));
  count.textContent = `${records.length}`;
}
