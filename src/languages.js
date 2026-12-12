export const languages = {
  zh: ['zh-CN', '简体中文'],
  fz: ['zh-Hant', '繁體中文'],
  en: ['en', 'English'],
  ja: ['ja', '日本語'],
  ko: ['ko', '한국어'],
  de: ['de', 'Deutsch'],
  fr: ['fr', 'Français'],
  it: ['it', 'Italiano'],
};

export const languagePath = code => code === 'zh' ? '/' : '/' + code + '/';

export function interpolate(text, ...values) {
  return text.replace(/\{(\d+)\}/g, (_, i) => values[i] ?? '');
}
