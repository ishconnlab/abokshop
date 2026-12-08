import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSupportedLanguage,
  resolveStoredLanguage,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  translate,
  TranslationKey,
} from './i18n';

test('supported languages validate and fallback cleanly', () => {
  assert.equal(isSupportedLanguage('en'), true);
  assert.equal(isSupportedLanguage('fr'), true);
  assert.equal(isSupportedLanguage('rw'), true);
  assert.equal(isSupportedLanguage('de'), false);

  assert.equal(resolveStoredLanguage('FR'), 'fr');
  assert.equal(resolveStoredLanguage('rw'), 'rw');
  assert.equal(resolveStoredLanguage('unknown'), 'en');
  assert.equal(resolveStoredLanguage(null), 'en');
});

test('all translation dictionaries contain every key with non-empty localized strings', () => {
  const keys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
  for (const { code } of SUPPORTED_LANGUAGES) {
    for (const key of keys) {
      const val = translate(code, key);
      assert.equal(typeof val, 'string');
      assert.ok(val.trim().length > 0, `Missing translation for ${code}.${key}`);
    }
  }
  assert.notEqual(translate('en', 'hero.shopCollection'), translate('fr', 'hero.shopCollection'));
  assert.notEqual(translate('en', 'hero.shopCollection'), translate('rw', 'hero.shopCollection'));
});
