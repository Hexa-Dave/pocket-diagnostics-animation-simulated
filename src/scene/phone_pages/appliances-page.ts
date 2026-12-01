import { APPLIANCE_TYPES, getAppliances } from '../../nodes/appliance-registry';
import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';

export function createAppliancesPage(): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-dashboard';
  page.setAttribute('aria-label', 'Appliances');
  page.appendChild(createPhoneHeader('Appliances'));
  page.insertAdjacentHTML('beforeend', `
    <section class="dashboard-profile" aria-label="Demo profile status">
      <span class="profile-avatar" aria-hidden="true">AM</span>
      <span class="profile-copy">
        <strong>Alex M.</strong>
        <small>DEMO ACCOUNT</small>
      </span>
      <span class="profile-status">ACTIVE</span>
    </section>

    <section class="dashboard-register" aria-label="Register appliance">
      <h3><span aria-hidden="true">⊞</span> REGISTER NEW APPLIANCE</h3>
      <div class="dashboard-actions">
        <button type="button" class="action-primary" data-open-appliance-registration="tag">
          <span aria-hidden="true">▦</span> Scan QR / Tag
        </button>
        <button type="button" data-open-appliance-registration="manual">
          <span aria-hidden="true">⊕</span> Manual Entry
        </button>
      </div>
      <form class="appliance-registration-form" data-appliance-registration hidden>
        <p data-registration-message role="status" aria-live="polite"></p>
        <label>
          <span>APPLIANCE NAME</span>
          <input name="registration-name" type="text" maxlength="70" required autocomplete="off" placeholder="e.g. Kitchen dishwasher">
        </label>
        <label>
          <span>APPLIANCE TYPE</span>
          <select name="registration-type" required></select>
        </label>
        <label>
          <span>MODEL / TAG NUMBER</span>
          <input name="registration-model" type="text" maxlength="70" autocomplete="off" placeholder="Optional">
        </label>
        <label>
          <span>LOCATION</span>
          <input name="registration-location" type="text" maxlength="50" autocomplete="off" placeholder="Optional">
        </label>
        <div class="registration-form-actions">
          <button type="submit" class="action-primary">Add Appliance</button>
          <button type="button" data-close-appliance-registration>Cancel</button>
        </div>
      </form>
      <p class="registration-feedback" data-registration-feedback role="status" aria-live="polite"></p>
    </section>

    <section class="dashboard-diagnosis">
      <p class="dashboard-eyebrow">USER-LOGGED APPLIANCES</p>
      <h3>START APPLIANCE DIAGNOSIS</h3>
      <p class="dashboard-description">Select a registered appliance to review its details and report a symptom.</p>
    </section>

    <section class="dashboard-appliance">
      <span class="appliance-ready">READY FOR PREVIEW</span>
      <div class="appliance-summary">
        <span class="appliance-icon" aria-hidden="true">
          <span>◇</span>
          <small>LOCAL</small>
        </span>
        <span class="appliance-copy">
          <strong data-appliance-name-summary>Demo Dishwasher</strong>
          <small data-appliance-model-summary>MODEL: DEMO-800</small>
          <small data-appliance-type-summary>TYPE: DISHWASHER</small>
        </span>
      </div>
      <button type="button" class="action-primary diagnosis-action" data-phone-page="diagnostics">
        Start Diagnostic Check <span>OPEN →</span>
      </button>

      <div class="dashboard-audit">
        <h3>PREVENTIVE HEALTH AUDIT<br>&amp; WARRANTY INFORMATION</h3>
        <p>General maintenance guidance only; warranty eligibility has not been verified.</p>
        <button type="button" data-phone-page="safety"><span aria-hidden="true">◇</span> Preventive Health Audit <span>OPEN →</span></button>
      </div>
    </section>

    <section class="dashboard-switch" aria-label="Appliance details for this case">
      <div class="switch-copy">
        <small>APPLIANCE DETAILS FOR THIS CASE</small>
        <select class="appliance-selection" name="case-appliance" aria-label="Select registered appliance"></select>
      </div>
      <span class="switch-count" data-registered-appliance-count></span>
    </section>
  `);

  const typeSelect = page.querySelector<HTMLSelectElement>('[name="registration-type"]');
  if (!typeSelect) {
    throw new Error('Appliance registration type selector was not created');
  }
  for (const type of APPLIANCE_TYPES) {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type;
    typeSelect.appendChild(option);
  }

  refreshApplianceOptions(page);
  page.appendChild(createPhoneNavigation('appliances'));
  return page;
}

export function refreshApplianceOptions(page: HTMLDivElement, selectedId?: string): void {
  const select = page.querySelector<HTMLSelectElement>('[name="case-appliance"]');
  const count = page.querySelector<HTMLElement>('[data-registered-appliance-count]');
  if (!select || !count) {
    throw new Error('Appliance selection controls were not created');
  }

  const currentId = selectedId ?? select.value;
  const appliances = getAppliances();
  select.replaceChildren();
  for (const appliance of appliances) {
    const option = document.createElement('option');
    option.value = appliance.id;
    option.textContent = appliance.model
      ? `${appliance.name} · ${appliance.model}`
      : `${appliance.name} · model not provided`;
    select.appendChild(option);
  }
  select.value = appliances.some((appliance) => appliance.id === currentId)
    ? currentId
    : appliances[0]?.id ?? '';
  count.textContent = `${appliances.length} REGISTERED`;
}
