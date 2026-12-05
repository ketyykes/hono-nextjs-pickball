import { describe, it, expect } from 'vitest'
import { getQuestionBank } from './question-bank'
import { QUESTION_BANK } from './questions'
import { QUESTION_BANK_EN } from './questions.en'

describe('getQuestionBank', () => {
  it('依語系回傳對應的題庫', () => {
    // toBe 比對同一參照：選擇器不得複製題庫，否則呼叫端無法確認拿到的是原始資料
    expect(getQuestionBank('zh-TW')).toBe(QUESTION_BANK)
    expect(getQuestionBank('en')).toBe(QUESTION_BANK_EN)
  })
})
