import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';
import { SYMPTOMS } from '../../nodes/symptom-workflows';

export function createDiagnosticsPage(): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-diagnostic-screen';
  page.setAttribute('aria-label', 'Diagnostic preview');
  page.appendChild(createPhoneHeader('Diagnostics', 'appliances'));
  page.insertAdjacentHTML('beforeend', `
    <div class="diagnostic-scroll" data-page-scroll role="region" aria-label="Diagnostic preview details" tabindex="0">
      <section class="diagnostic-card diagnostic-setup" aria-label="Appliance details">
        <div class="diagnostic-section-heading">
          <strong>MACHINE TYPE</strong>
          <span>SUPPORTED DEMO</span>
        </div>
        <div class="machine-type-grid" aria-label="Selected registered appliance type">
          <span class="machine-type selected" data-appliance-type>▣ &nbsp;Dishwasher</span>
        </div>

        <div class="diagnostic-field">
          <span>BRAND &amp; MODEL SELECTION</span>
          <span class="diagnostic-readonly-value" data-appliance-model>Demo Dishwasher [DEMO-800]</span>
        </div>

        <div class="diagnostic-section-heading age-heading">
          <strong>MACHINE AGE / IN-SERVICE DATE</strong>
        </div>
        <label class="diagnostic-field">
          <span>APPROXIMATE AGE</span>
          <select class="diagnostic-select" name="case-age">
            <option value="unknown">Not sure — ask during the conversation</option>
            <option value="under-1">Under 1 year</option>
            <option value="1-3">1–3 years</option>
            <option value="4-7">4–7 years</option>
            <option value="8-plus">8+ years</option>
          </select>
        </label>

        <div class="diagnostic-section-heading evidence-heading">
          <strong>DIAGNOSTIC EVIDENCE UPLOAD</strong>
          <span class="optional-tag">OPTIONAL · PREVIEW</span>
        </div>
        <div class="evidence-grid">
          <button type="button" data-file-picker="photo">
            <strong>▧</strong>
            <span>Select Photo / QR Tag</span>
            <small>Files remain local; no image analysis is performed</small>
          </button>
          <button type="button" data-file-picker="audio">
            <strong>♫</strong>
            <span>Select Audio Sample</span>
            <small>Files remain local; no audio analysis is performed</small>
          </button>
        </div>
        <input class="diagnostic-file-input" type="file" accept="image/*" data-file-input="photo" tabindex="-1" aria-hidden="true">
        <input class="diagnostic-file-input" type="file" accept="audio/*" data-file-input="audio" tabindex="-1" aria-hidden="true">
        <p class="diagnostic-file-status" aria-live="polite">Evidence is optional and is not analyzed by this simulator.</p>
      </section>

      <section class="diagnostic-card fault-card">
        <div class="diagnostic-section-heading fault-heading">
          <strong>FAULT CLASSIFICATION &amp; SEVERITY</strong>
          <span>DEMO PREVIEW</span>
        </div>
        <div class="diagnostic-intro">
          <h2>What issue are you experiencing?</h2>
          <p>Select one reported symptom. Its category and triage guidance will appear below; this is not a diagnosis.</p>
        </div>

        <label class="diagnostic-field symptom-selection">
          <span>REPORTED SYMPTOM</span>
          <select class="diagnostic-select" name="symptoms" data-symptom-select aria-label="Select a reported symptom">
            <option value="">-- Select a symptom --</option>
          </select>
        </label>

        <section class="symptom-category-result" data-symptom-category-result aria-live="polite" hidden>
          <div class="category-heading">
            <strong data-category-title></strong>
            <span data-category-tag></span>
          </div>
          <p data-category-description></p>
        </section>

        <label class="diagnostic-coverage-option">
          <input name="coverage-review" type="checkbox">
          <span>Also review manufacturer warranty or appliance insurance coverage</span>
        </label>

        <p class="diagnostic-intake-error" role="alert" hidden>Select at least one symptom before continuing to Scan.</p>

        <section class="triage-card" aria-label="Diagnostic triage summary">
          <div class="diagnostic-section-heading triage-heading">
            <strong>DIAGNOSTIC TRIAGE SUMMARY</strong>
            <span data-triage-classification>AWAITING SYMPTOM</span>
          </div>
          <div class="triage-result">
            <div>
              <small>SELECTED SYMPTOM</small>
              <h2 data-triage-title>No symptom selected</h2>
              <p data-triage-target>Target: Demo Dishwasher · DEMO-800</p>
            </div>
            <span class="triage-icon" aria-hidden="true">i</span>
          </div>
          <div class="symptom-summary">
            <strong>OBSERVED SYMPTOM</strong>
            <p data-symptom-summary>None selected yet.</p>
          </div>
          <div class="safe-guidance" data-triage-guidance>
            <strong data-triage-guidance-title>SAFE NEXT STEP</strong>
            <p data-triage-guidance-copy>Select a symptom to see its recommended safe next step.</p>
          </div>
        </section>
      </section>
    </div>
    <div class="diagnostic-actions">
      <button type="button" class="guided-diagnosis-button" data-start-scan-diagnosis>
        Start Guided Self-Diagnosis
      </button>
    </div>
  `);

  const symptomSelect = page.querySelector<HTMLSelectElement>('[data-symptom-select]');
  if (!symptomSelect) {
    throw new Error('Diagnostic symptom selector was not created');
  }
  for (const symptom of SYMPTOMS) {
    const option = document.createElement('option');
    option.value = symptom.code;
    option.textContent = symptom.label;
    symptomSelect.appendChild(option);
  }

  for (const kind of ['photo', 'audio'] as const) {
    const picker = page.querySelector<HTMLButtonElement>(`[data-file-picker="${kind}"]`);
    const input = page.querySelector<HTMLInputElement>(`[data-file-input="${kind}"]`);
    const status = page.querySelector<HTMLParagraphElement>('.diagnostic-file-status');
    if (!picker || !input || !status) {
      throw new Error(`Evidence picker "${kind}" was not created`);
    }

    picker.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      status.textContent = file
        ? `${file.name} selected locally. No upload or analysis was performed.`
        : 'Evidence is optional and is not analyzed by this simulator.';
    });
  }
  page.appendChild(createPhoneNavigation('diagnostics'));
  return page;
}
