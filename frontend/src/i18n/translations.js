export const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', short: 'VN', currency: 'VND' },
  { code: 'en', label: 'English', short: 'EN', currency: 'USD' },
  { code: 'ko', label: '한국어', short: 'KR', currency: 'KRW' },
  { code: 'ja', label: '日本語', short: 'JP', currency: 'JPY' },
  { code: 'th', label: 'ภาษาไทย', short: 'TH', currency: 'THB' },
];

export const CURRENCIES = [
  { code: 'VND', symbol: 'VND', rate: 1 },
  { code: 'USD', symbol: 'USD', rate: 1 / 25000 },
  { code: 'KRW', symbol: 'KRW', rate: 1 / 18 },
  { code: 'JPY', symbol: 'JPY', rate: 1 / 165 },
  { code: 'THB', symbol: 'THB', rate: 1 / 720 },
];


import vi from './locales/vi';
import en from './locales/en';
import ko from './locales/ko';
import ja from './locales/ja';
import th from './locales/th';

export const TRANSLATIONS = { vi, en, ko, ja, th };
