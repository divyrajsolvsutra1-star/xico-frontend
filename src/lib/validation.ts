export const PHONE_REGEX = /^\d{10}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizePhoneInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 10);
}

export function validatePhone(phone: string, required = false): string | undefined {
  const val = phone.trim();
  if (!val) {
    return required ? "Mobile number is required." : undefined;
  }
  if (!PHONE_REGEX.test(val)) {
    return "Mobile number must be exactly 10 digits.";
  }
  return undefined;
}

export function validateEmail(email: string, required = false): string | undefined {
  const val = email.trim();
  if (!val) {
    return required ? "Email address is required." : undefined;
  }
  if (!EMAIL_REGEX.test(val)) {
    return "Enter a valid email address (e.g. name@domain.com).";
  }
  return undefined;
}
