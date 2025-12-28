/**
 * SMS Character Counter for Bengali Text
 * 
 * This utility calculates SMS parts and costs for messages containing
 * Bengali text, which requires UTF-16 encoding (70 chars/SMS vs 160 for GSM-7).
 * 
 * Encoding rules:
 * - GSM-7: Standard ASCII + extended characters (160 chars single, 153 chars multipart)
 * - UTF-16: Required for Bengali/non-GSM characters (70 chars single, 67 chars multipart)
 * 
 * Bangladesh SMS costs (typical):
 * - ৳1.00 per SMS segment
 * - UTF-16 messages cost more because they use fewer characters per segment
 */

/**
 * GSM-7 character set (basic + extended)
 * Characters outside this set require UTF-16 encoding
 */
const GSM_7_BASIC_CHARS = new Set([
  // Basic GSM-7 characters (7-bit encoding)
  '@', '£', '$', '¥', 'è', 'é', 'ù', 'ì', 'ò', 'Ç', '\n', 'Ø', 'ø', '\r',
  'Å', 'å', 'Δ', '_', 'Φ', 'Γ', 'Λ', 'Ω', 'Π', 'Ψ', 'Σ', 'Θ', 'Ξ',
  'Æ', 'æ', 'ß', 'É', ' ', '!', '"', '#', '¤', '%', '&', "'", '(', ')',
  '*', '+', ',', '-', '.', '/', '0', '1', '2', '3', '4', '5', '6', '7',
  '8', '9', ':', ';', '<', '=', '>', '?', '¡', 'A', 'B', 'C', 'D', 'E',
  'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S',
  'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'Ä', 'Ö', 'Ñ', 'Ü', '§', '¿', 'a',
  'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o',
  'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', 'ä', 'ö', 'ñ',
  'ü', 'à',
]);

/**
 * Extended GSM-7 characters (count as 2 characters)
 */
const GSM_7_EXTENDED_CHARS = new Set([
  '|', '^', '€', '{', '}', '[', ']', '~', '\\',
]);

/**
 * SMS encoding type
 */
export type SMSEncoding = 'GSM-7' | 'UTF-16';

/**
 * SMS calculation result
 */
export interface SMSCalculation {
  /** Detected encoding type */
  encoding: SMSEncoding;
  /** Total character count */
  charCount: number;
  /** Maximum characters per single SMS */
  maxCharsPerSMS: number;
  /** Maximum characters per SMS segment in multipart messages */
  maxCharsMultipart: number;
  /** Number of SMS segments required */
  smsCount: number;
  /** Characters remaining in current segment */
  remainingChars: number;
  /** Estimated cost in BDT (৳1.00 per segment) */
  costBDT: number;
  /** Whether the message is multipart */
  isMultipart: boolean;
  /** Characters that forced UTF-16 encoding (if any) */
  nonGsmChars: string[];
}

/**
 * Check if a character is in the GSM-7 basic character set
 */
function isGSM7BasicChar(char: string): boolean {
  return GSM_7_BASIC_CHARS.has(char);
}

/**
 * Check if a character is in the GSM-7 extended character set
 */
function isGSM7ExtendedChar(char: string): boolean {
  return GSM_7_EXTENDED_CHARS.has(char);
}

/**
 * Detect if text requires UTF-16 encoding
 * Returns true if any character is outside GSM-7 character set
 */
export function requiresUTF16(text: string): boolean {
  for (const char of text) {
    if (!isGSM7BasicChar(char) && !isGSM7ExtendedChar(char)) {
      return true;
    }
  }
  return false;
}

/**
 * Check if text contains Bengali characters
 * Bengali Unicode range: U+0980 to U+09FF
 */
export function containsBengali(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

/**
 * Get characters that require UTF-16 encoding
 */
export function getNonGSMChars(text: string): string[] {
  const nonGsmChars: string[] = [];
  const seen = new Set<string>();
  
  for (const char of text) {
    if (!isGSM7BasicChar(char) && !isGSM7ExtendedChar(char) && !seen.has(char)) {
      nonGsmChars.push(char);
      seen.add(char);
    }
  }
  
  return nonGsmChars;
}

/**
 * Count GSM-7 character length (extended chars count as 2)
 */
function countGSM7Length(text: string): number {
  let length = 0;
  for (const char of text) {
    if (isGSM7ExtendedChar(char)) {
      length += 2; // Extended chars use escape sequence
    } else {
      length += 1;
    }
  }
  return length;
}

/**
 * Calculate SMS parts and cost for given text
 * 
 * @param text - The SMS message text
 * @param costPerSMS - Cost per SMS segment in BDT (default: 1.00)
 * @returns SMS calculation including segment count and cost
 * 
 * @example
 * // English text (GSM-7)
 * calculateSMSCost("Hello World")
 * // { encoding: "GSM-7", charCount: 11, smsCount: 1, costBDT: 1, ... }
 * 
 * // Bengali text (UTF-16)
 * calculateSMSCost("আপনার অর্ডার নিশ্চিত হয়েছে")
 * // { encoding: "UTF-16", charCount: 27, smsCount: 1, costBDT: 1, ... }
 * 
 * // Long Bengali text (multipart)
 * calculateSMSCost("আপনার অর্ডার নম্বর ১২৩৪৫ সফলভাবে গ্রহণ করা হয়েছে। মোট মূল্য ৳৫,০০০। ডেলিভারি ৩-৫ কার্যদিবস।")
 * // { encoding: "UTF-16", charCount: 85, smsCount: 2, costBDT: 2, ... }
 */
export function calculateSMSCost(
  text: string,
  costPerSMS = 1.0
): SMSCalculation {
  const isUTF16 = requiresUTF16(text);
  const encoding: SMSEncoding = isUTF16 ? 'UTF-16' : 'GSM-7';
  
  // Character limits based on encoding
  const maxCharsPerSMS = isUTF16 ? 70 : 160;
  const maxCharsMultipart = isUTF16 ? 67 : 153;
  
  // Calculate character count
  const charCount = isUTF16 ? text.length : countGSM7Length(text);
  
  // Calculate SMS count
  let smsCount: number;
  let isMultipart: boolean;
  
  if (charCount === 0) {
    smsCount = 0;
    isMultipart = false;
  } else if (charCount <= maxCharsPerSMS) {
    smsCount = 1;
    isMultipart = false;
  } else {
    smsCount = Math.ceil(charCount / maxCharsMultipart);
    isMultipart = true;
  }
  
  // Calculate remaining characters
  let remainingChars: number;
  if (charCount === 0) {
    remainingChars = maxCharsPerSMS;
  } else if (!isMultipart) {
    remainingChars = maxCharsPerSMS - charCount;
  } else {
    const usedInLastSegment = charCount % maxCharsMultipart;
    remainingChars = usedInLastSegment === 0 ? 0 : maxCharsMultipart - usedInLastSegment;
  }
  
  // Get non-GSM characters if UTF-16
  const nonGsmChars = isUTF16 ? getNonGSMChars(text) : [];
  
  return {
    encoding,
    charCount,
    maxCharsPerSMS,
    maxCharsMultipart,
    smsCount,
    remainingChars,
    costBDT: smsCount * costPerSMS,
    isMultipart,
    nonGsmChars,
  };
}

/**
 * Format SMS cost for display
 * 
 * @example
 * formatSMSCost(2.5) // "৳2.50"
 * formatSMSCost(2.5, true) // "৳২.৫০"
 */
export function formatSMSCost(
  costBDT: number,
  useBengaliNumerals = false
): string {
  const formatted = `৳${costBDT.toFixed(2)}`;
  
  if (useBengaliNumerals) {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return formatted.replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
  }
  
  return formatted;
}

/**
 * Get SMS character counter display text
 * 
 * @example
 * getSMSCounterText("Hello") 
 * // "5/160 characters | 1 SMS | ৳1.00"
 * 
 * getSMSCounterText("আপনার অর্ডার নিশ্চিত", true)
 * // "২০/৭০ অক্ষর | ১ SMS | ৳১.০০"
 */
export function getSMSCounterText(
  text: string,
  useBengali = false,
  costPerSMS = 1.0
): string {
  const calc = calculateSMSCost(text, costPerSMS);
  const maxChars = calc.isMultipart ? calc.maxCharsMultipart : calc.maxCharsPerSMS;
  
  if (useBengali) {
    const toBengaliNum = (n: number | string) => {
      const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return String(n).replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
    };
    
    const charText = `${toBengaliNum(calc.charCount)}/${toBengaliNum(maxChars)} অক্ষর`;
    const smsText = `${toBengaliNum(calc.smsCount)} SMS`;
    const costText = formatSMSCost(calc.costBDT, true);
    
    return `${charText} | ${smsText} | ${costText}`;
  }
  
  const charText = `${calc.charCount}/${maxChars} characters`;
  const smsText = `${calc.smsCount} SMS`;
  const costText = formatSMSCost(calc.costBDT, false);
  
  return `${charText} | ${smsText} | ${costText}`;
}

/**
 * SMS templates for common notifications
 */
export const SMS_TEMPLATES = {
  /** OTP verification (keep short for single SMS) */
  otp: {
    en: (code: string, minutes = 10) => 
      `Your verification code is: ${code}. Valid for ${minutes} minutes.`,
    bn: (code: string, minutes = 10) => 
      `আপনার যাচাই কোড: ${code}। ${minutes} মিনিট পর্যন্ত বৈধ।`,
  },
  
  /** Order confirmation */
  orderConfirmation: {
    en: (orderNumber: string, total: string) => 
      `Order #${orderNumber} confirmed! Total: ${total}. We'll notify you when shipped.`,
    bn: (orderNumber: string, total: string) => 
      `অর্ডার #${orderNumber} নিশ্চিত! মোট: ${total}। শিপমেন্টের সময় জানাব।`,
  },
  
  /** Order shipped */
  orderShipped: {
    en: (orderNumber: string, trackingUrl: string) => 
      `Order #${orderNumber} shipped! Track: ${trackingUrl}`,
    bn: (orderNumber: string, trackingUrl: string) => 
      `অর্ডার #${orderNumber} শিপ হয়েছে! ট্র্যাক: ${trackingUrl}`,
  },
  
  /** Order delivered */
  orderDelivered: {
    en: (orderNumber: string) => 
      `Order #${orderNumber} delivered! Thank you for shopping with us.`,
    bn: (orderNumber: string) => 
      `অর্ডার #${orderNumber} ডেলিভার হয়েছে! কেনাকাটার জন্য ধন্যবাদ।`,
  },
  
  /** Delivery OTP */
  deliveryOTP: {
    en: (code: string) => 
      `Your delivery OTP: ${code}. Share ONLY with delivery person.`,
    bn: (code: string) => 
      `ডেলিভারি OTP: ${code}। শুধু ডেলিভারি বয়কে দিন।`,
  },
} as const;

/**
 * Get estimated SMS cost for a template
 * 
 * @example
 * getTemplateSMSCost('otp', 'bn', ['123456', 10])
 * // { charCount: 32, smsCount: 1, costBDT: 1 }
 */
export function getTemplateSMSCost<
  T extends keyof typeof SMS_TEMPLATES,
  L extends keyof typeof SMS_TEMPLATES[T]
>(
  template: T,
  locale: L,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params: Parameters<typeof SMS_TEMPLATES[T][L] extends (...args: any[]) => string ? typeof SMS_TEMPLATES[T][L] : never>
): Pick<SMSCalculation, 'charCount' | 'smsCount' | 'costBDT'> {
  const templateFn = SMS_TEMPLATES[template][locale] as (...args: typeof params) => string;
  const text = templateFn(...params);
  const { charCount, smsCount, costBDT } = calculateSMSCost(text);
  
  return { charCount, smsCount, costBDT };
}
