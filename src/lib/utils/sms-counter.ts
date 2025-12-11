/**
 * SMS Character Counter and Cost Calculator
 * 
 * Handles UTF-16 encoding for Bengali text and GSM-7 for English text.
 * Bengali text uses 70 characters per SMS vs 160 for English.
 */

/**
 * SMS encoding types
 */
export type SMSEncoding = 'GSM-7' | 'UTF-16';

/**
 * SMS calculation result
 */
export interface SMSCalculation {
  encoding: SMSEncoding;
  charCount: number;
  maxCharsPerSMS: number;
  maxCharsMultipart: number;
  smsCount: number;
  costBDT: number;
  remainingChars: number;
  isBengali: boolean;
}

/**
 * GSM-7 character set (basic Latin characters)
 * These characters use 7 bits per character (160 chars per SMS)
 */
const GSM_7_CHARS =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?' +
  '¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';

/**
 * GSM-7 extended characters (count as 2 characters)
 */
const GSM_7_EXTENDED = '^{}\\[~]|€';

/**
 * Check if text contains Bengali characters
 */
export function hasBengaliCharacters(text: string): boolean {
  // Bengali Unicode range: U+0980 to U+09FF
  return /[\u0980-\u09FF]/.test(text);
}

/**
 * Check if text is GSM-7 compatible
 */
export function isGSM7Compatible(text: string): boolean {
  for (const char of text) {
    if (!GSM_7_CHARS.includes(char) && !GSM_7_EXTENDED.includes(char)) {
      return false;
    }
  }
  return true;
}

/**
 * Count actual GSM-7 characters (extended chars count as 2)
 */
export function countGSM7Chars(text: string): number {
  let count = 0;
  for (const char of text) {
    if (GSM_7_EXTENDED.includes(char)) {
      count += 2; // Extended chars count as 2
    } else {
      count += 1;
    }
  }
  return count;
}

/**
 * Detect SMS encoding type
 */
export function detectSMSEncoding(text: string): SMSEncoding {
  // If text contains Bengali or other non-GSM-7 characters, use UTF-16
  if (hasBengaliCharacters(text) || !isGSM7Compatible(text)) {
    return 'UTF-16';
  }
  return 'GSM-7';
}

/**
 * Calculate SMS parts and cost for text
 * 
 * @param text - The SMS text content
 * @param costPerSMS - Cost per SMS in BDT (default: 1.00)
 * @returns SMS calculation details
 */
export function calculateSMSCost(
  text: string,
  costPerSMS: number = 1.0
): SMSCalculation {
  // Detect encoding
  const encoding = detectSMSEncoding(text);
  const isBengali = hasBengaliCharacters(text);

  // Character limits
  const maxCharsPerSMS = encoding === 'UTF-16' ? 70 : 160;
  const maxCharsMultipart = encoding === 'UTF-16' ? 67 : 153;

  // Count characters
  const charCount = encoding === 'GSM-7' 
    ? countGSM7Chars(text) 
    : text.length;

  // Calculate SMS count
  let smsCount: number;
  if (charCount === 0) {
    smsCount = 0;
  } else if (charCount <= maxCharsPerSMS) {
    smsCount = 1;
  } else {
    smsCount = Math.ceil(charCount / maxCharsMultipart);
  }

  // Calculate cost
  const costBDT = smsCount * costPerSMS;

  // Calculate remaining characters
  let remainingChars: number;
  if (smsCount === 0) {
    remainingChars = maxCharsPerSMS;
  } else if (smsCount === 1) {
    remainingChars = maxCharsPerSMS - charCount;
  } else {
    remainingChars = (smsCount * maxCharsMultipart) - charCount;
  }

  return {
    encoding,
    charCount,
    maxCharsPerSMS,
    maxCharsMultipart,
    smsCount,
    costBDT,
    remainingChars,
    isBengali,
  };
}

/**
 * Get SMS encoding info message
 */
export function getSMSEncodingInfo(encoding: SMSEncoding): string {
  if (encoding === 'UTF-16') {
    return 'Bengali text uses UTF-16 encoding (70 chars/SMS)';
  }
  return 'English text uses GSM-7 encoding (160 chars/SMS)';
}

/**
 * Get SMS character limit for encoding
 */
export function getSMSCharLimit(
  encoding: SMSEncoding,
  multipart: boolean = false
): number {
  if (encoding === 'UTF-16') {
    return multipart ? 67 : 70;
  }
  return multipart ? 153 : 160;
}

/**
 * Validate SMS text length
 */
export function validateSMSLength(
  text: string,
  maxSMS: number = 3
): { valid: boolean; message?: string } {
  const calc = calculateSMSCost(text);
  
  if (calc.smsCount > maxSMS) {
    return {
      valid: false,
      message: `Message is too long (${calc.smsCount} SMS). Maximum ${maxSMS} SMS allowed.`,
    };
  }
  
  return { valid: true };
}

/**
 * Split long SMS into parts
 */
export function splitSMS(text: string): string[] {
  const encoding = detectSMSEncoding(text);
  const maxChars = getSMSCharLimit(encoding, true); // Use multipart limit
  
  const parts: string[] = [];
  let currentPart = '';
  
  for (const char of text) {
    if (currentPart.length >= maxChars) {
      parts.push(currentPart);
      currentPart = '';
    }
    currentPart += char;
  }
  
  if (currentPart.length > 0) {
    parts.push(currentPart);
  }
  
  return parts;
}

/**
 * Format SMS cost display
 */
export function formatSMSCost(cost: number, locale: 'en' | 'bn' = 'en'): string {
  if (locale === 'bn') {
    return `৳${cost.toFixed(2)}`;
  }
  return `৳${cost.toFixed(2)}`;
}

/**
 * Get SMS count display text
 */
export function getSMSCountText(
  count: number,
  locale: 'en' | 'bn' = 'en'
): string {
  if (locale === 'bn') {
    return count === 1 ? '১টি এসএমএস' : `${count}টি এসএমএস`;
  }
  return count === 1 ? '1 SMS' : `${count} SMS`;
}

/**
 * Get remaining chars display text
 */
export function getRemainingCharsText(
  remaining: number,
  locale: 'en' | 'bn' = 'en'
): string {
  if (locale === 'bn') {
    return `${remaining} অক্ষর বাকি`;
  }
  return `${remaining} characters remaining`;
}
