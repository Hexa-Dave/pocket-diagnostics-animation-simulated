export const PHONE_PAGE_IDS = [
  'appliances',
  'diagnostics',
  'scan',
  'guides',
  'safety',
  'account'
] as const;

export type PhonePageId = typeof PHONE_PAGE_IDS[number];

export function isPhonePageId(value: string): value is PhonePageId {
  return PHONE_PAGE_IDS.some((pageId) => pageId === value);
}
