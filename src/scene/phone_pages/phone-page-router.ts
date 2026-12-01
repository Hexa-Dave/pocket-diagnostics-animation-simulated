import { getAppliances, isApplianceType, registerAppliance, type ApplianceRecord } from '../../nodes/appliance-registry';
import { createAppliancesPage, refreshApplianceOptions } from './appliances-page';
import { createAccountPage, renderAccountAppliances } from './account-page';
import { createDiagnosticsPage } from './diagnostics-page';
import { createSafetyPage } from './safety-page';
import { createScanPage } from './scan-page';
import { isPhonePageId, PHONE_PAGE_IDS, type PhonePageId } from './types';
import { SYMPTOMS, type CustomerInput } from '../../nodes/symptom-workflows';
import { findDemoScanCase } from '../../nodes/demo-scan-case-library';

export class PhonePageRouter {
  public readonly element: HTMLDivElement;

  private readonly pages: Record<PhonePageId, HTMLDivElement>;
  private readonly categoryTwoConfidence = new Map<string, number>();
  private currentPage: PhonePageId = 'appliances';
  private previousPage: PhonePageId = 'appliances';

  public constructor(
    guidesPage: HTMLDivElement,
    private readonly onStartGuidedDiagnosis: (input: CustomerInput) => void,
    private readonly onOpenTechnicianGuidance: () => void,
    private readonly sidePageTitle: HTMLElement,
    private readonly titleRail: HTMLElement
  ) {
    this.element = document.createElement('div');
    this.element.className = 'phone-pages';

    this.pages = {
      appliances: createAppliancesPage(),
      diagnostics: createDiagnosticsPage(),
      scan: createScanPage(),
      guides: guidesPage,
      safety: createSafetyPage(),
      account: createAccountPage()
    };

    for (const pageId of PHONE_PAGE_IDS) {
      this.element.appendChild(this.pages[pageId]);
    }

    this.element.addEventListener('click', this.handleNavigation);
    this.element.addEventListener('input', this.handleInput);
    this.element.addEventListener('change', this.handleInput);
    this.element.addEventListener('submit', this.handleSubmit);
    this.activate('appliances', false);
    this.updatePageSummaries();
  }

  public show(pageId: PhonePageId): void {
    if (pageId !== this.currentPage) {
      this.previousPage = this.currentPage;
    }
    this.element.hidden = false;
    this.activate(pageId, true);
  }

  public resetForNewCase(): void {
    this.categoryTwoConfidence.clear();
    refreshApplianceOptions(
      this.pages.appliances,
      this.requireElement<HTMLSelectElement>('appliances', '[name="case-appliance"]').value
    );
    this.requireElement<HTMLSelectElement>('diagnostics', '[name="case-age"]').value = 'unknown';
    this.requireElement<HTMLInputElement>('diagnostics', '[name="coverage-review"]').checked = false;
    for (const symptom of this.element.querySelectorAll<HTMLSelectElement>('[name="symptoms"]')) {
      symptom.value = '';
    }
    for (const input of this.element.querySelectorAll<HTMLInputElement>('[data-file-input]')) {
      input.value = '';
    }
    this.clearDiagnosticError();
    this.updatePageSummaries();
    this.show('appliances');
  }

  private readonly handleNavigation = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const backTarget = event.target.closest<HTMLElement>('[data-phone-back="previous"]');
    if (backTarget && this.element.contains(backTarget)) {
      event.preventDefault();
      this.returnToPreviousPage();
      return;
    }

    const registrationTarget = event.target.closest<HTMLButtonElement>('[data-open-appliance-registration]');
    if (registrationTarget && this.element.contains(registrationTarget)) {
      event.preventDefault();
      const mode = registrationTarget.dataset.openApplianceRegistration;
      if (mode !== 'tag' && mode !== 'manual') {
        throw new Error(`Unknown appliance registration mode "${mode ?? ''}"`);
      }
      this.openRegistrationForm(mode);
      return;
    }

    const closeRegistrationTarget = event.target.closest<HTMLButtonElement>('[data-close-appliance-registration]');
    if (closeRegistrationTarget && this.element.contains(closeRegistrationTarget)) {
      event.preventDefault();
      this.closeRegistrationForm();
      return;
    }

    const safetyDispatchTarget = event.target.closest<HTMLElement>('[data-open-safety-dispatch]');
    if (safetyDispatchTarget && this.element.contains(safetyDispatchTarget)) {
      event.preventDefault();
      this.show('safety');
      const safetyScroll = this.requireElement<HTMLElement>('safety', '[data-page-scroll]');
      safetyScroll.scrollTop = safetyScroll.scrollHeight;
      this.requireElement<HTMLButtonElement>('safety', '.safety-dispatch-button').focus();
      return;
    }

    const technicianGuidanceTarget = event.target.closest<HTMLElement>('[data-open-technician-guidance]');
    if (technicianGuidanceTarget && this.element.contains(technicianGuidanceTarget)) {
      event.preventDefault();
      this.onOpenTechnicianGuidance();
      return;
    }

    const scanDiagnosisTarget = event.target.closest<HTMLElement>('[data-start-scan-diagnosis]');
    if (scanDiagnosisTarget && this.element.contains(scanDiagnosisTarget)) {
      event.preventDefault();
      const input = this.readCustomerInput();
      if (input.symptoms.length === 0) {
        this.show('diagnostics');
        this.showDiagnosticError();
        return;
      }
      this.show('scan');
      return;
    }

    const guidedDiagnosisTarget = event.target.closest<HTMLElement>('[data-start-guided-diagnosis]');
    if (guidedDiagnosisTarget && this.element.contains(guidedDiagnosisTarget)) {
      event.preventDefault();
      const input = this.readCustomerInput();
      if (input.symptoms.length === 0) {
        this.show('diagnostics');
        this.showDiagnosticError();
        return;
      }
      this.onStartGuidedDiagnosis(input);
      return;
    }

    const navigationTarget = event.target.closest<HTMLElement>('[data-phone-page]');
    if (!navigationTarget || !this.element.contains(navigationTarget)) {
      return;
    }

    const pageId = navigationTarget.dataset.phonePage;
    if (!pageId || !isPhonePageId(pageId)) {
      throw new Error(`Unknown phone page "${pageId ?? ''}"`);
    }

    event.preventDefault();
    this.show(pageId);
  };

  private returnToPreviousPage(): void {
    const previousPage = this.previousPage;
    this.previousPage = this.currentPage;
    this.show(previousPage);
  }

  private readonly handleInput = (event: Event): void => {
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) {
      return;
    }
    if (event.target.closest('[data-appliance-registration]')) {
      return;
    }
    this.clearDiagnosticError();
    this.updatePageSummaries();
  };

  private readonly handleSubmit = (event: SubmitEvent): void => {
    if (!(event.target instanceof HTMLFormElement)
      || !event.target.matches('[data-appliance-registration]')) {
      return;
    }
    event.preventDefault();

    const form = event.target;
    const message = this.requireElement<HTMLElement>('appliances', '[data-registration-message]');
    const name = this.requireElement<HTMLInputElement>('appliances', '[name="registration-name"]').value.trim();
    const typeValue = this.requireElement<HTMLSelectElement>('appliances', '[name="registration-type"]').value;
    if (!name) {
      message.textContent = 'Enter an appliance name before saving.';
      this.requireElement<HTMLInputElement>('appliances', '[name="registration-name"]').focus();
      return;
    }
    if (!isApplianceType(typeValue)) {
      message.textContent = 'Choose a valid appliance type before saving.';
      this.requireElement<HTMLSelectElement>('appliances', '[name="registration-type"]').focus();
      return;
    }

    let record: ApplianceRecord;
    try {
      record = registerAppliance({
        name,
        type: typeValue,
        model: this.requireElement<HTMLInputElement>('appliances', '[name="registration-model"]').value,
        location: this.requireElement<HTMLInputElement>('appliances', '[name="registration-location"]').value
      });
    } catch (error) {
      message.textContent = error instanceof Error
        ? `Unable to save this appliance: ${error.message}`
        : 'Unable to save this appliance because local storage is unavailable.';
      return;
    }
    form.reset();
    form.hidden = true;
    this.requireElement<HTMLElement>('appliances', '[data-registration-feedback]').textContent =
      `${record.name} added to your account and selected for this case.`;
    refreshApplianceOptions(this.pages.appliances, record.id);
    renderAccountAppliances(this.pages.account);
    this.updatePageSummaries();
  };

  private openRegistrationForm(mode: 'tag' | 'manual'): void {
    const form = this.requireElement<HTMLFormElement>('appliances', '[data-appliance-registration]');
    const message = this.requireElement<HTMLElement>('appliances', '[data-registration-message]');
    this.requireElement<HTMLElement>('appliances', '[data-registration-feedback]').textContent = '';
    form.hidden = false;
    message.textContent = mode === 'tag'
      ? 'QR / tag reading is unavailable in this preview. Enter the appliance details below to register it.'
      : 'Enter the appliance details to add it to this account.';
    this.requireElement<HTMLInputElement>('appliances', '[name="registration-name"]').focus();
  }

  private closeRegistrationForm(): void {
    const form = this.requireElement<HTMLFormElement>('appliances', '[data-appliance-registration]');
    form.reset();
    form.hidden = true;
    this.requireElement<HTMLElement>('appliances', '[data-registration-message]').textContent = '';
  }

  private readCustomerInput(appliance = this.getSelectedAppliance()): CustomerInput {
    const ageSelect = this.requireElement<HTMLSelectElement>('diagnostics', '[name="case-age"]');
    const ageValue = ageSelect.value;
    const symptoms = Array.from(
      this.element.querySelectorAll<HTMLSelectElement>('[name="symptoms"]'),
      (select) => select.value
    ).filter(Boolean);
    const evidenceDescription = Array.from(
      this.element.querySelectorAll<HTMLInputElement>('[data-file-input]'),
      (input) => Array.from(input.files ?? [], (file) => file.name)
    ).flat();
    const ageDescription = ageSelect.selectedOptions[0]?.textContent?.trim() ?? '';
    const selectedSymptom = SYMPTOMS.find((symptom) => symptoms.includes(symptom.code));
    const demoMatch = appliance?.type === 'Dishwasher' && selectedSymptom?.category === 'diy'
      ? findDemoScanCase(selectedSymptom.code)
      : undefined;
    const scanDescription = selectedSymptom
      ? demoMatch
        ? `Local demo case-library match: ${demoMatch.title}; illustrative match confidence ${demoMatch.confidence}%, demo success estimate ${demoMatch.diySuccessRate}%, estimated ${demoMatch.estimatedMinutes} minutes.`
        : selectedSymptom.category === 'warranty'
          ? `No safe DIY demo match for ${selectedSymptom.label}; a professional assessment is recommended.`
          : `No appliance-specific demo case match is available for ${selectedSymptom.label} on ${appliance?.type ?? 'an unselected appliance'}.`
      : '';

    return {
      appliance: Boolean(appliance),
      model: Boolean(appliance?.model.trim()),
      age: ageValue !== 'unknown',
      insuranceWarranty: this.requireElement<HTMLInputElement>(
        'diagnostics',
        '[name="coverage-review"]'
      ).checked,
      symptoms,
      applianceDescription: appliance
        ? `${appliance.name} (${appliance.type}) · ${appliance.location}`
        : '',
      modelDescription: appliance?.model ?? '',
      ageDescription: ageValue === 'unknown' ? '' : ageDescription,
      scanDescription,
      evidenceDescription
    };
  }

  private updatePageSummaries(): void {
    const appliance = this.getSelectedAppliance();
    const modelLabel = appliance?.model || 'Not provided';
    const applianceName = appliance?.name ?? 'No appliance selected';
    this.requireElement<HTMLElement>('appliances', '[data-appliance-model-summary]')
      .textContent = `MODEL: ${modelLabel.toUpperCase()}`;
    this.requireElement<HTMLElement>('appliances', '[data-appliance-name-summary]')
      .textContent = applianceName;
    this.requireElement<HTMLElement>('appliances', '[data-appliance-type-summary]')
      .textContent = `TYPE: ${appliance?.type.toUpperCase() ?? 'NOT SELECTED'}`;
    this.requireElement<HTMLElement>('diagnostics', '[data-appliance-model]')
      .textContent = appliance
        ? `${appliance.name} [${modelLabel}]`
        : 'No appliance selected';
    this.requireElement<HTMLElement>('diagnostics', '[data-appliance-type]')
      .textContent = `▣ ${appliance?.type ?? 'No appliance selected'}`;

    const selected = this.readSelectedSymptoms();
    const symptom = selected[0];
    this.updateScanResult(symptom, appliance);
    const title = this.requireElement<HTMLElement>('diagnostics', '[data-triage-title]');
    const summary = this.requireElement<HTMLElement>('diagnostics', '[data-symptom-summary]');
    const categoryResult = this.requireElement<HTMLElement>(
      'diagnostics',
      '[data-symptom-category-result]'
    );
    const categoryTitle = this.requireElement<HTMLElement>('diagnostics', '[data-category-title]');
    const categoryTag = this.requireElement<HTMLElement>('diagnostics', '[data-category-tag]');
    const categoryDescription = this.requireElement<HTMLElement>(
      'diagnostics',
      '[data-category-description]'
    );
    const triageClassification = this.requireElement<HTMLElement>(
      'diagnostics',
      '[data-triage-classification]'
    );
    const triageTarget = this.requireElement<HTMLElement>('diagnostics', '[data-triage-target]');
    const guidance = this.requireElement<HTMLElement>('diagnostics', '[data-triage-guidance]');
    const guidanceTitle = this.requireElement<HTMLElement>(
      'diagnostics',
      '[data-triage-guidance-title]'
    );
    const guidanceCopy = this.requireElement<HTMLElement>(
      'diagnostics',
      '[data-triage-guidance-copy]'
    );
    const category = symptom?.category;
    const isDiy = category === 'diy';
    const isWarranty = category === 'warranty';

    categoryResult.hidden = !symptom;
    categoryResult.classList.toggle('is-diy', isDiy);
    categoryResult.classList.toggle('is-warranty', isWarranty);
    guidance.classList.toggle('is-warranty', isWarranty);
    triageClassification.classList.toggle('is-diy', isDiy);
    triageClassification.classList.toggle('is-warranty', isWarranty);
    triageTarget.textContent = `Target: ${applianceName} · ${modelLabel}`;

    if (!symptom) {
      title.textContent = 'No symptom selected';
      summary.textContent = 'None selected yet.';
      triageClassification.textContent = 'AWAITING SYMPTOM';
      guidanceTitle.textContent = 'SAFE NEXT STEP';
      guidanceCopy.textContent = 'Select one symptom to see its category and recommended next step.';
    } else if (isDiy) {
      title.textContent = symptom.label;
      summary.textContent = symptom.label;
      categoryTitle.textContent = '✓ CATEGORY 1: DIY CHECKS POSSIBLE';
      categoryTag.textContent = 'MANUAL-APPROVED';
      categoryDescription.textContent = 'Start with visible checks and the appliance manual. Do not remove covers or touch wiring.';
      triageClassification.textContent = 'CATEGORY 1 · SAFE CHECKS';
      guidanceTitle.textContent = 'SAFE DIY GUIDANCE';
      guidanceCopy.textContent = 'Use only manufacturer-approved, non-invasive checks. Stop if damage or danger signs are present.';
    } else {
      title.textContent = symptom.label;
      summary.textContent = symptom.label;
      categoryTitle.textContent = '⚠ CATEGORY 2: WARRANTY / SAFETY CAUTION';
      categoryTag.textContent = 'TECHNICIAN ADVISED';
      categoryDescription.textContent = 'Some causes involve electrical, sealed, or internal components. Opening the appliance may create safety risks and could affect warranty or insurance. Check your terms and contact a qualified technician.';
      triageClassification.textContent = 'CATEGORY 2 · TECHNICIAN ADVISED';
      guidanceTitle.textContent = 'TECHNICIAN ADVISED';
      guidanceCopy.textContent = 'Do not open the appliance. Warranty and insurance terms vary; check with your provider before repairs.';
    }
  }

  private updateScanResult(
    symptom: typeof SYMPTOMS[number] | undefined,
    appliance: ApplianceRecord | undefined
  ): void {
    const status = this.requireElement<HTMLElement>('scan', '[data-scan-status]');
    const scanSymptom = this.requireElement<HTMLElement>('scan', '[data-scan-symptom]');
    const scanAppliance = this.requireElement<HTMLElement>('scan', '[data-scan-appliance]');
    const scanType = this.requireElement<HTMLElement>('scan', '[data-scan-type]');
    const scanModel = this.requireElement<HTMLElement>('scan', '[data-scan-model]');
    const scanLocation = this.requireElement<HTMLElement>('scan', '[data-scan-location]');
    const scanModelMetric = this.requireElement<HTMLElement>('scan', '[data-scan-model-metric]');
    const scanInputSummary = this.requireElement<HTMLElement>('scan', '[data-scan-input-summary]');
    const scanProfile = this.requireElement<HTMLElement>('scan', '[data-scan-profile-match]');
    const confidence = this.requireElement<HTMLElement>('scan', '[data-scan-confidence]');
    const confidenceLabel = this.requireElement<HTMLElement>('scan', '[data-scan-confidence-label]');
    const duration = this.requireElement<HTMLElement>('scan', '[data-scan-duration]');
    const durationUnit = this.requireElement<HTMLElement>('scan', '[data-scan-duration-unit]');
    const guidance = this.requireElement<HTMLElement>('scan', '[data-scan-guidance]');
    const icon = this.requireElement<HTMLElement>('scan', '[data-scan-icon]');
    const tier = this.requireElement<HTMLElement>('scan', '[data-scan-tier]');
    const title = this.requireElement<HTMLElement>('scan', '[data-scan-solution-title]');
    const description = this.requireElement<HTMLElement>('scan', '[data-scan-solution-description]');
    const successWrap = this.requireElement<HTMLElement>('scan', '[data-scan-success-wrap]');
    const successRate = this.requireElement<HTMLElement>('scan', '[data-scan-success-rate]');
    const steps = this.requireElement<HTMLOListElement>('scan', '[data-scan-steps]');
    const guideAction = this.requireElement<HTMLButtonElement>('scan', '[data-scan-guide-action]');
    const modelLabel = appliance?.model || 'Not provided';
    const match = appliance?.type === 'Dishwasher' && symptom?.category === 'diy'
      ? findDemoScanCase(symptom.code)
      : undefined;
    const isWarranty = symptom?.category === 'warranty';
    const ageSelect = this.requireElement<HTMLSelectElement>('diagnostics', '[name="case-age"]');
    const age = ageSelect.value === 'unknown'
      ? 'Not provided'
      : ageSelect.selectedOptions[0]?.textContent?.trim() ?? 'Not provided';
    const coverageRequested = this.requireElement<HTMLInputElement>(
      'diagnostics',
      '[name="coverage-review"]'
    ).checked;
    const evidence = Array.from(
      this.element.querySelectorAll<HTMLInputElement>('[data-file-input]'),
      (input) => Array.from(input.files ?? [], (file) => file.name)
    ).flat();

    scanSymptom.textContent = symptom?.label ?? 'Select a symptom in Diagnostics';
    scanAppliance.textContent = appliance?.name ?? 'Not selected';
    scanType.textContent = appliance?.type ?? 'Not selected';
    scanModel.textContent = modelLabel;
    scanLocation.textContent = appliance?.location ?? 'Not provided';
    scanModelMetric.textContent = modelLabel;
    scanProfile.textContent = appliance?.type ?? 'No profile';
    scanInputSummary.textContent =
      `Age: ${age} · Coverage review: ${coverageRequested ? 'Requested' : 'Not requested'} · Evidence: ${evidence.length ? `${evidence.join(', ')} (not analyzed)` : 'None'}`;
    guidance.classList.toggle('is-diy', Boolean(match));
    guidance.classList.toggle('is-warranty', Boolean(isWarranty));
    guidance.classList.toggle('is-unmatched', Boolean(symptom) && !match && !isWarranty);
    successWrap.hidden = !match;
    steps.replaceChildren();
    steps.hidden = !match;
    guideAction.disabled = !symptom || !appliance;

    if (!symptom) {
      status.textContent = 'WAITING FOR DIAG INPUT';
      confidence.textContent = '—';
      confidenceLabel.textContent = 'DEMO MATCH';
      duration.textContent = '—';
      durationUnit.textContent = 'MINUTES';
      icon.textContent = '…';
      tier.textContent = 'DEMO CASE LIBRARY';
      title.textContent = 'Select a symptom on Diagnostics';
      description.textContent = 'The selected symptom will be matched against the local demo case library.';
      successRate.textContent = '—';
      guideAction.textContent = 'Select a symptom in Diagnostics';
      return;
    }

    if (isWarranty) {
      let confidencePercent = this.categoryTwoConfidence.get(symptom.code);
      if (confidencePercent === undefined) {
        confidencePercent = Math.floor(Math.random() * 20) + 1;
        this.categoryTwoConfidence.set(symptom.code, confidencePercent);
      }
      status.textContent = 'PRO REVIEW RECOMMENDED';
      confidence.textContent = `${confidencePercent}%`;
      confidenceLabel.textContent = 'CATEGORY 2 ESTIMATE';
      duration.textContent = '—';
      durationUnit.textContent = 'NOT ESTIMATED';
      icon.textContent = '!';
      tier.textContent = 'CATEGORY 2 · SAFETY / WARRANTY CAUTION';
      title.textContent = 'No DIY path recommended';
      description.textContent = 'This symptom may involve electrical, sealed, or internal components. The demo will not provide repair steps; consult a qualified technician.';
      successRate.textContent = '—';
      guideAction.textContent = 'Continue Guided Safety Review';
      return;
    }

    if (!appliance) {
      status.textContent = 'PROFILE REQUIRED';
      confidence.textContent = '—';
      confidenceLabel.textContent = 'DEMO MATCH';
      duration.textContent = '—';
      durationUnit.textContent = 'NOT AVAILABLE';
      icon.textContent = '!';
      tier.textContent = 'SELECT AN APPLIANCE';
      title.textContent = 'Appliance profile required';
      description.textContent = 'Select a registered appliance on the Appliances page before checking for a demo case match.';
      successRate.textContent = '—';
      guideAction.textContent = 'Select an appliance first';
      return;
    }

    if (match) {
      status.textContent = 'DEMO MATCH FOUND';
      confidence.textContent = `${match.confidence}%`;
      confidenceLabel.textContent = 'DEMO MATCH';
      duration.textContent = `${match.estimatedMinutes}`;
      durationUnit.textContent = 'MINUTES';
      icon.textContent = '✓';
      tier.textContent = 'SAFE DIY TIER 1 · DEMO GUIDE';
      title.textContent = match.title;
      description.textContent = 'A similar case has a reproducible, non-invasive guide. This match does not confirm the cause.';
      successRate.textContent = `${match.diySuccessRate}%`;
      guideAction.textContent = 'Start Step-by-Step DIY Guide';
      for (const stepText of match.safeSteps) {
        const step = document.createElement('li');
        step.textContent = stepText;
        steps.appendChild(step);
      }
      return;
    }

    confidence.textContent = '—';
    confidenceLabel.textContent = 'NO MATCH';
    duration.textContent = '—';
    durationUnit.textContent = 'NOT ESTIMATED';
    successRate.textContent = '—';
    icon.textContent = '?';
    status.textContent = 'NO DEMO MATCH';
    tier.textContent = 'APPLIANCE-SPECIFIC CASE NEEDED';
    title.textContent = 'No reproducible match found';
    description.textContent = `The local demo library does not include a safe path for ${symptom.label} on this ${appliance.type} profile. Continue to the guided conversation for a careful assessment.`;
    guideAction.textContent = 'Continue Guided Assessment';
  }

  private readSelectedSymptoms(): typeof SYMPTOMS[number][] {
    const selectedCodes = new Set(
      Array.from(
        this.element.querySelectorAll<HTMLSelectElement>('[name="symptoms"]'),
        (select) => select.value
      ).filter(Boolean)
    );
    return SYMPTOMS.filter((symptom) => selectedCodes.has(symptom.code));
  }

  private getSelectedAppliance(): ApplianceRecord | undefined {
    const selectedId = this.requireElement<HTMLSelectElement>(
      'appliances',
      '[name="case-appliance"]'
    ).value;
    return getAppliances().find((appliance) => appliance.id === selectedId);
  }

  private showDiagnosticError(): void {
    this.requireElement<HTMLElement>('diagnostics', '.diagnostic-intake-error').hidden = false;
    this.requireElement<HTMLSelectElement>('diagnostics', '[name="symptoms"]').focus();
  }

  private clearDiagnosticError(): void {
    this.requireElement<HTMLElement>('diagnostics', '.diagnostic-intake-error').hidden = true;
  }

  private requireElement<T extends Element>(pageId: PhonePageId, selector: string): T {
    const element = this.pages[pageId].querySelector<T>(selector);
    if (!element) {
      throw new Error(`Phone page "${pageId}" is missing "${selector}"`);
    }
    return element;
  }

  private activate(pageId: PhonePageId, moveFocus: boolean): void {
    const activePage = this.pages[pageId];
    if (!activePage) {
      throw new Error(`Phone page "${pageId}" is not registered`);
    }

    for (const registeredPageId of PHONE_PAGE_IDS) {
      this.pages[registeredPageId].hidden = registeredPageId !== pageId;
    }

    for (const navigationButton of this.element.querySelectorAll<HTMLButtonElement>('.phone-nav-link')) {
      const isActive = navigationButton.dataset.phonePage === pageId;
      navigationButton.classList.toggle('active', isActive);
      if (isActive) {
        navigationButton.setAttribute('aria-current', 'page');
      } else {
        navigationButton.removeAttribute('aria-current');
      }
    }

    this.currentPage = pageId;
    const pageTitle = activePage.querySelector<HTMLElement>('[data-page-heading]')?.textContent?.trim();
    if (pageTitle) {
      this.sidePageTitle.textContent = pageTitle;
      this.titleRail.setAttribute('aria-label', `POCKET DIAGNOSTICS · ${pageTitle}`);
    }
    activePage.querySelector<HTMLElement>('[data-page-scroll]')?.scrollTo(0, 0);
    if (moveFocus) {
      activePage.querySelector<HTMLElement>('[data-page-heading]')?.focus();
    }
  }
}
