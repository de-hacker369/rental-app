/** The number as WhatsApp wants it: digits only, with the country. "0700 000 001" becomes "255700000001". */
export function whatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `255${digits.slice(1)}`;
  return digits.length <= 9 ? `255${digits}` : digits;
}
/** With a text, WhatsApp opens with that message ready. The person sends it themselves. */
export const whatsAppLink = (phone: string, text?: string) => `https://wa.me/${whatsAppNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const callLink = (phone: string) => `tel:${phone.replace(/[^+\d]/g, "")}`;
