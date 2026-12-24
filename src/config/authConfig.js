export const DEFAULT_ALLOWED_DOMAINS = [
  'university.edu',
  'college.edu',
  'edu',
  'edu.in',
  'ac.in',
];

export const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Artificial Intelligence & Data Science',
  'Information Technology',
  'Electronics & Communication',
  'Mathematics & Computing',
  'Software Engineering',
  'Electrical Engineering',
];

export const ROLES = ['Student', 'Faculty'];

export const YEARS_OF_STUDY = [
  '1st Year (Freshman)',
  '2nd Year (Sophomore)',
  '3rd Year (Junior)',
  '4th Year (Senior)',
  'Postgraduate / Masters',
  'PhD / Research Scholar',
  'Faculty / Lecturer',
];

export const DOMAIN_STORAGE_KEY = 'sbs_allowed_domains';

export function getAllowedDomains() {
  try {
    const saved = localStorage.getItem(DOMAIN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_ALLOWED_DOMAINS;
}

export function saveAllowedDomains(domains) {
  try {
    localStorage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(domains));
  } catch {
    // ignore storage errors
  }
}

export function validateCollegeEmail(email, allowedDomains = getAllowedDomains()) {
  const trimmed = (email || '').trim().toLowerCase();
  const basicRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!trimmed) {
    return { valid: false, message: 'College email is required.' };
  }
  if (!basicRegex.test(trimmed)) {
    return { valid: false, message: 'Please enter a valid email address.' };
  }
  const domainPart = trimmed.split('@')[1];
  const matches = allowedDomains.some((rule) => {
    const cleanRule = rule.trim().toLowerCase().replace(/^@/, '');
    if (!cleanRule) return false;
    return domainPart === cleanRule || domainPart.endsWith(`.${cleanRule}`);
  });

  if (!matches) {
    return {
      valid: false,
      message: `Please use an approved college domain (e.g. @university.edu, .edu, .edu.in, .ac.in).`,
    };
  }
  return { valid: true, message: '' };
}
