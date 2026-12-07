// ==========================================
// PHONE VALIDATION (TRAI STANDARDS) & OTP UTILS
// ==========================================

export const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)', length: 10, flag: '🇮🇳', standard: 'TRAI 10-digit (starts 6–9)' },
  { code: '+1', label: 'USA / Canada (+1)', length: 10, flag: '🇺🇸', standard: 'NANP 10-digit' },
  { code: '+44', label: 'UK (+44)', length: 10, flag: '🇬🇧', standard: '10-digit mobile' },
  { code: '+971', label: 'UAE (+971)', length: 9, flag: '🇦🇪', standard: '9-digit mobile (starts 5)' },
  { code: '+61', label: 'Australia (+61)', length: 9, flag: '🇦🇺', standard: '9-digit mobile (starts 4)' },
  { code: '+65', label: 'Singapore (+65)', length: 8, flag: '🇸🇬', standard: '8-digit mobile (starts 8–9)' }
];

/**
 * Validates a phone number against country-specific telecom rules.
 * For +91 (India), enforces TRAI 10-digit mobile numbering standards:
 * - Exactly 10 digits
 * - First digit must be 6, 7, 8, or 9
 * - Rejects repeating single-digit dummy numbers (e.g., 9999999999)
 */
export function validatePhoneByCountry(countryCode, rawNumber) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  const fullPhone = `${countryCode} ${digits}`;

  if (!digits) {
    return { valid: false, cleanNumber: '', fullPhone, error: 'Please enter a mobile number.' };
  }

  // Reject identical repeating digits across all countries
  if (/^(\d)\1{6,}$/.test(digits)) {
    return {
      valid: false,
      cleanNumber: digits,
      fullPhone,
      error: 'Invalid number: all-identical repeating digits are not permitted.'
    };
  }

  if (countryCode === '+91') {
    if (digits.length !== 10) {
      return {
        valid: false,
        cleanNumber: digits,
        fullPhone,
        error: `TRAI Standard: Indian mobile numbers must be exactly 10 digits (entered ${digits.length}).`
      };
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        cleanNumber: digits,
        fullPhone,
        error: 'TRAI Standard: Indian mobile numbers must begin with 6, 7, 8, or 9.'
      };
    }
    return { valid: true, cleanNumber: digits, fullPhone, error: '' };
  }

  const rule = COUNTRY_CODES.find(c => c.code === countryCode) || { length: 10 };
  if (digits.length !== rule.length) {
    return {
      valid: false,
      cleanNumber: digits,
      fullPhone,
      error: `Mobile number for ${countryCode} must be ${rule.length} digits.`
    };
  }

  return { valid: true, cleanNumber: digits, fullPhone, error: '' };
}

/**
 * Generates a 6-digit numeric OTP for guest verification.
 */
export function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}
