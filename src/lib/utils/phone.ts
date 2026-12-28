import { parsePhoneNumberFromString } from "libphonenumber-js";

export interface NormalizedPhoneResult {
  valid: boolean;
  countryCode: string;
  nationalNumber: string;
  e164: string;
  digitsOnly: string;
  error?: string;
}

export function normalizeWhatsAppNumber(
  countryCodeRaw: string,
  phoneRaw: string
): NormalizedPhoneResult {
  const cleanCode = countryCodeRaw.trim().startsWith("+")
    ? countryCodeRaw.trim()
    : `+${countryCodeRaw.trim().replace(/[^\d]/g, "")}`;

  const rawTrimmed = phoneRaw.trim();
  const digits = rawTrimmed.replace(/[^\d]/g, "");

  if (!digits) {
    return {
      valid: false,
      countryCode: cleanCode || "+91",
      nationalNumber: "",
      e164: "",
      digitsOnly: "",
      error: "WhatsApp number is required.",
    };
  }

  // If user pasted full international number with +, parse directly
  const candidate = rawTrimmed.startsWith("+")
    ? rawTrimmed
    : `${cleanCode}${digits}`;

  const parsed = parsePhoneNumberFromString(candidate);

  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      countryCode: cleanCode || "+91",
      nationalNumber: digits,
      e164: "",
      digitsOnly: "",
      error: `Invalid WhatsApp phone number for country code ${cleanCode || "+91"}.`,
    };
  }

  const e164 = parsed.number; // e.g. +919876543210
  return {
    valid: true,
    countryCode: `+${parsed.countryCallingCode}`,
    nationalNumber: parsed.nationalNumber,
    e164,
    digitsOnly: e164.replace(/[^\d]/g, ""),
  };
}
