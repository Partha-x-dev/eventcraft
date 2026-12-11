import type { FormField } from './types.ts';

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function sanitizeImageUrl(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'event';
}

export function validateDynamicResponses(
  fields: FormField[],
  rawResponses: unknown
): {
  valid: boolean;
  errors: Record<string, string>;
  cleaned: Record<string, string | boolean | string[]>;
} {
  const errors: Record<string, string> = {};
  const cleaned: Record<string, string | boolean | string[]> = {};

  if (!rawResponses || typeof rawResponses !== 'object' || Array.isArray(rawResponses)) {
    return { valid: false, errors: { _form: 'Invalid form submission format.' }, cleaned };
  }

  const input = rawResponses as Record<string, unknown>;

  for (const field of fields) {
    const val = input[field.id];

    if (field.type === 'checkbox') {
      if (field.options && field.options.length > 0) {
        const selected = Array.isArray(val)
          ? val.filter((v): v is string => typeof v === 'string' && field.options!.includes(v))
          : [];
        if (field.required && selected.length === 0) {
          errors[field.id] = `${field.label} requires at least one selection.`;
        }
        cleaned[field.id] = selected;
      } else {
        const checked = Boolean(val);
        if (field.required && !checked) {
          errors[field.id] = `${field.label} is required.`;
        }
        cleaned[field.id] = checked;
      }
      continue;
    }

    const strVal = typeof val === 'string' || typeof val === 'number' ? String(val).trim() : '';

    if (field.required && !strVal) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (strVal) {
      if (field.type === 'email' && !isValidEmail(strVal)) {
        errors[field.id] = `Please enter a valid email address for ${field.label}.`;
      } else if (field.type === 'phone' && !isValidPhone(strVal)) {
        errors[field.id] = `Please enter a valid phone number (7–15 digits) for ${field.label}.`;
      } else if (field.type === 'number' && Number.isNaN(Number(strVal))) {
        errors[field.id] = `${field.label} must be a valid number.`;
      } else if (
        (field.type === 'dropdown' || field.type === 'radio') &&
        field.options &&
        field.options.length > 0 &&
        !field.options.includes(strVal)
      ) {
        errors[field.id] = `Invalid option selected for ${field.label}.`;
      }
    }

    cleaned[field.id] = strVal;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleaned,
  };
}

export function escapeCsvCell(value: unknown): string {
  let text = '';
  if (Array.isArray(value)) {
    text = value.join('; ');
  } else if (typeof value === 'boolean') {
    text = value ? 'Yes' : 'No';
  } else if (value !== null && value !== undefined) {
    text = String(value);
  }
  // Prevent CSV formula injection in Excel/Google Sheets
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}
