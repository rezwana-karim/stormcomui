/**
 * Utility exports
 * 
 * Centralized exports for all utility functions.
 */

// Bengali number formatting utilities
export {
  toBengaliNumerals,
  toWesternNumerals,
  hasBengaliNumerals,
  hasBengaliText,
  formatBengaliCurrency,
  formatBengaliNumber,
  formatBengaliDate,
  formatBengaliPhoneNumber,
  formatBengaliPercentage,
  getBengaliOrdinal,
  getBengaliGreeting,
  formatBengaliRelativeTime,
  type BengaliCurrencyOptions,
} from './bengali-numbers';

// SMS counter utilities
export {
  calculateSMSCost,
  requiresUTF16,
  containsBengali,
  getNonGSMChars,
  formatSMSCost,
  getSMSCounterText,
  SMS_TEMPLATES,
  getTemplateSMSCost,
  type SMSEncoding,
  type SMSCalculation,
} from './sms-counter';
