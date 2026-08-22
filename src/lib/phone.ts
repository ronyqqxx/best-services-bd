const BD_LOCAL = /^01[3-9]\d{8}$/;

export function normalizeBdPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  const local = digits.startsWith("88") ? digits.slice(2) : digits;
  if (!BD_LOCAL.test(local)) return null;
  return local;
}

export function maskPhone(phone: string) {
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(-3)}`;
}
