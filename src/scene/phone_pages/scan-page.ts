import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';

export function createScanPage(): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-scan-page';
  page.setAttribute('aria-label', 'Simulated diagnostic match');
  page.appendChild(createPhoneHeader('Scan Match'));
  page.insertAdjacentHTML('beforeend', `
    <main class="scan-scroll" data-page-scroll role="region" aria-label="Diagnostic match details" tabindex="0">
      <section class="scan-context-card" aria-label="Selected diagnostic problem">
        <div class="scan-context-heading">
          <span class="scan-context-icon" aria-hidden="true">⌕</span>
          <span class="scan-context-copy">
            <small>DEMO CASE LIBRARY MATCH</small>
            <strong data-scan-symptom>No symptom selected</strong>
          </span>
          <span class="scan-status-badge" data-scan-status>WAITING FOR DIAG INPUT</span>
        </div>
        <p>Profile: <span data-scan-appliance>Demo Dishwasher</span> · Type: <span data-scan-type>Dishwasher</span> · Model: <span data-scan-model>DEMO-800</span> · Location: <span data-scan-location>Kitchen</span></p>
        <p class="scan-input-summary" data-scan-input-summary>Age: Not provided · Coverage review: Not requested · Evidence: None</p>
      </section>

      <section class="scan-metrics" aria-label="Case match estimates">
        <div>
          <small>CONFIDENCE</small>
          <strong data-scan-confidence>—</strong>
          <span data-scan-confidence-label>DEMO MATCH</span>
        </div>
        <div>
          <small>PROFILE MATCH</small>
          <strong data-scan-profile-match>Awaiting</strong>
          <span data-scan-model-metric>DEMO-800</span>
        </div>
        <div>
          <small>EST. TIME</small>
          <strong data-scan-duration>—</strong>
          <span data-scan-duration-unit>MINUTES</span>
        </div>
      </section>

      <section class="scan-guidance-card" data-scan-guidance aria-label="Suggested solution path">
        <div class="scan-guidance-status">
          <span class="scan-shield" data-scan-icon aria-hidden="true">✓</span>
          <span>
            <small data-scan-tier>DEMO CASE LIBRARY</small>
            <strong data-scan-solution-title>Select a symptom on Diagnostics</strong>
          </span>
        </div>
        <p data-scan-solution-description>The selected symptom will be matched against the local demo case library.</p>
        <div class="scan-success-row" data-scan-success-wrap hidden>
          <span>DEMO DIY SUCCESS ESTIMATE</span>
          <strong data-scan-success-rate>—</strong>
        </div>
        <ol class="scan-safe-steps" data-scan-steps hidden></ol>
        <p class="scan-demo-disclaimer">Illustrative demo-library estimates only. This is not a live sensor scan, confirmed diagnosis, or guaranteed success rate.</p>
      </section>
    </main>
    <div class="scan-actions">
      <button type="button" class="guided-diagnosis-button scan-guided-cta" data-start-guided-diagnosis data-scan-guide-action disabled>
        Select a symptom in Diagnostics
      </button>
      <button type="button" class="scan-pro-cta" data-open-safety-dispatch>
        Too Intimidating? Consult a Certified Pro
      </button>
    </div>
  `);
  page.appendChild(createPhoneNavigation('scan'));
  return page;
}
