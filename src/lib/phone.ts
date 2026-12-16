/** Normalizes a Nepali mobile number to its 10 local digits (98XXXXXXXX). */
export function localMobile(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('977') ? digits.slice(3) : digits;
}

export const telUrl = (phone: string) => `tel:${localMobile(phone)}`;
export const whatsappUrl = (phone: string, text?: string) =>
  `https://wa.me/977${localMobile(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
