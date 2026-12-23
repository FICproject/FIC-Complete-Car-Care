// AUTO-GENERATED from packages/shared-core — do not edit directly.
// Run `npm run sync:shared` from the repository root after changing shared-core.

/**
 * Shared validation rules for FIC CCCP websites and mobile apps.
 */
import { PASSWORD_RULES } from './constants.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value) {
  return EMAIL_RE.test(String(value || '').trim());
}

export function normalizeMobileDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

export function isValidMobile(value) {
  const digits = normalizeMobileDigits(value);
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
}

export function validateLoginIdentifier(identifier) {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) {
    return { valid: false, type: null, value: '', message: 'Please enter your Mobile Number or Email ID.' };
  }
  if (trimmed.includes('@')) {
    if (!isValidEmail(trimmed)) {
      return { valid: false, type: 'email', value: trimmed, message: 'Please enter a valid Email ID.' };
    }
    return { valid: true, type: 'email', value: trimmed.toLowerCase(), message: '' };
  }
  const digits = normalizeMobileDigits(trimmed);
  if (digits.length === 10) {
    return { valid: true, type: 'phone', value: digits, message: '' };
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return { valid: true, type: 'phone', value: digits.slice(2), message: '' };
  }
  return {
    valid: false,
    type: 'phone',
    value: trimmed,
    message: 'Enter a valid 10-digit Mobile Number or Email ID.',
  };
}

export function validatePassword(password, minLength = PASSWORD_RULES.minLength) {
  const val = String(password || '');
  if (!val) {
    return { valid: false, message: 'Password is required.' };
  }
  if (val.length < minLength) {
    return { valid: false, message: `Password must be at least ${minLength} characters.` };
  }
  return { valid: true, message: '' };
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  if (!String(currentPassword || '').trim()) {
    return { valid: false, message: 'Please enter your current password.' };
  }
  const nextCheck = validatePassword(newPassword, PASSWORD_RULES.minLength);
  if (!nextCheck.valid) {
    return { valid: false, message: nextCheck.message };
  }
  if (
    PASSWORD_RULES.requireLetterAndNumber &&
    (!/[A-Za-z]/.test(String(newPassword)) || !/\d/.test(String(newPassword)))
  ) {
    return {
      valid: false,
      message: 'New password must be at least 8 characters long and include both letters and numbers.',
    };
  }
  if (String(newPassword) !== String(confirmPassword || '')) {
    return { valid: false, message: 'New password and confirm password do not match.' };
  }
  if (String(currentPassword) === String(newPassword)) {
    return { valid: false, message: 'New password must be different from your current password.' };
  }
  return { valid: true, message: '' };
}

export function validateInsuranceRequest(form = {}) {
  const name = String(form.customerName || '').trim();
  const phone = normalizeMobileDigits(form.customerPhone);
  const regNo = String(form.vehicleRegNo || '').trim().toUpperCase();
  const make = String(form.carMake || '').trim();
  const model = String(form.carModel || '').trim();

  if (!name) return { valid: false, message: 'Customer Name is required.' };
  if (phone.length < 10) return { valid: false, message: 'Please enter a valid 10-digit Mobile Number.' };
  if (!regNo) return { valid: false, message: 'Registration Number or "New Car" is required.' };
  if (!make) return { valid: false, message: 'Please select a Car Brand / Make.' };
  if (!model) return { valid: false, message: 'Car Model is required.' };
  return { valid: true, message: '' };
}
