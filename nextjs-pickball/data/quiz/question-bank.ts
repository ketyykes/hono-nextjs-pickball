import type { Locale } from '@/i18n/routing'
import { QUESTION_BANK, type Question } from './questions'
import { QUESTION_BANK_EN } from './questions.en'

// 只在 server 端呼叫：client 模組匯入本檔會把所有語系的題庫都打進 bundle。
// 用 Record<Locale, …> 查表，新增語系時 tsc 會逼著補齊題庫。
export const QUESTION_BANKS: Record<Locale, readonly Question[]> = {
  'zh-TW': QUESTION_BANK,
  en: QUESTION_BANK_EN,
}

export function getQuestionBank(locale: Locale): readonly Question[] {
  return QUESTION_BANKS[locale]
}
