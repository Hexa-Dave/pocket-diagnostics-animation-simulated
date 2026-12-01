import { createPhoneHeader, createPhoneNavigation } from './phone-chrome';

export function createSafetyPage(): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'phone-page phone-safety-page';
  page.setAttribute('aria-label', 'Safety and maintenance preview');
  page.appendChild(createPhoneHeader('Safety And Regulation'));
  page.insertAdjacentHTML('beforeend', `
    <main class="safety-scroll" data-page-scroll role="region" aria-label="Safety and maintenance information" tabindex="0">
      <section class="safety-diy-card" aria-labelledby="safety-diy-title">
        <div class="safety-card-heading">
          <span class="safety-diy-icon" aria-hidden="true">⚙</span>
          <div class="safety-diy-copy">
            <span class="safety-diy-badge">SAFE DIY ZONE</span>
            <p class="safety-risk-label">USER-SERVICEABLE ONLY · CHECK YOUR MODEL MANUAL</p>
            <h1 id="safety-diy-title">Drain Pump, Sump &amp; Impeller Debris Clearance</h1>
            <p>A routine maintenance task on some models. Follow the official manual for your exact appliance. This preview cannot verify hazards or confirm safe access; do not remove panels or touch wiring or energized parts.</p>
          </div>
        </div>
        <p class="safety-stop-note">Stop if access requires tools or panel removal, or if you notice smoke, a burning smell, heat, leaking, or damage. For gas odor, flames, sparks, or a carbon monoxide alarm, leave and contact local emergency services from a safe location.</p>
      </section>

      <section class="safety-policy-card" aria-labelledby="safety-policy-title">
        <div class="safety-policy-heading">
          <span class="safety-policy-icon" aria-hidden="true">◇</span>
          <h2 id="safety-policy-title">Warranty &amp; Statutory Legal Protections</h2>
          <span class="safety-policy-tag">DIR (EU) 2024/1799 · 2019/771</span>
        </div>
        <article class="safety-rule-card">
          <div class="safety-rule-title">
            <span aria-hidden="true">§</span>
            <h3>EU Right to Repair &amp; 2-Year Legal Guarantee</h3>
          </div>
          <p>Directive (EU) 2019/771 provides a minimum two-year period for seller liability for a lack of conformity. Directive (EU) 2024/1799 promotes repair for covered goods. Manual-approved routine cleaning does not by itself remove statutory rights; damage caused by improper work may affect a claim. Check national rules and your circumstances.</p>
        </article>
        <article class="safety-rule-card">
          <div class="safety-rule-title">
            <span class="safety-water-icon" aria-hidden="true">⌁</span>
            <h3>EN 1717 Backflow Prevention &amp; Drinking-Water Mandate</h3>
            <span class="safety-rule-reference is-blue">EN 1717 · DIR 2020/2184</span>
          </div>
          <p>Directive (EU) 2020/2184 sets drinking-water quality requirements; EN 1717 addresses protection against backflow contamination. Required safeguards depend on the installation and national rules. This preview does not certify compliance.</p>
        </article>
      </section>

      <section class="safety-preview-card" aria-label="Demo safety summary">
        <div class="safety-preview-heading">
          <span class="safety-preview-dot" aria-hidden="true"></span>
          <span>SIMULATED DIAGNOSTIC TELEMETRY · #PD-9924</span>
          <strong>PREVIEW</strong>
        </div>
        <button type="button" class="safety-dispatch-button" data-safety-dispatch>
          <span aria-hidden="true">↗</span>
          Dispatch Certified Technician
        </button>
        <p data-dispatch-status role="status">No live telemetry, emergency calling, or technician dispatch is connected.</p>
        <footer class="safety-footer-links" aria-label="Safety page shortcuts">
          <button type="button" data-phone-page="guides">
            <span aria-hidden="true">←</span> Return to Guides
          </button>
          <button type="button" data-phone-page="diagnostics">
            <span aria-hidden="true">⌂</span> Diagnostic Home
          </button>
        </footer>
      </section>
    </main>
  `);
  const dispatchButton = page.querySelector<HTMLButtonElement>('[data-safety-dispatch]');
  const dispatchStatus = page.querySelector<HTMLElement>('[data-dispatch-status]');
  if (!dispatchButton || !dispatchStatus) {
    throw new Error('Safety dispatch controls were not created');
  }
  dispatchButton.addEventListener('click', () => {
    dispatchStatus.textContent =
      'No dispatch request was sent. Contact an authorized service provider directly.';
  });
  page.appendChild(createPhoneNavigation('safety'));
  return page;
}
