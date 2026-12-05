import { describe, it, expect } from 'vitest'
import { CJK_PATTERN } from '@/tests/cjk'
import { QUESTION_BANK } from './questions'
import { QUESTION_BANK_EN } from './questions.en'

// 英文題庫必須與中文題庫逐題結構一致，否則同一份 useQuiz 邏輯在兩個語系下行為會分歧。
describe('QUESTION_BANK_EN', () => {
  it('英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致', () => {
    expect(QUESTION_BANK_EN.length).toBe(QUESTION_BANK.length)

    QUESTION_BANK.forEach((zh, index) => {
      const en = QUESTION_BANK_EN[index]
      expect(en.id, `第 ${index} 題 id`).toBe(zh.id)
      expect(en.type, `${zh.id} type`).toBe(zh.type)

      if (zh.type === 'multiple-choice' && en.type === 'multiple-choice') {
        expect(en.options.length, `${zh.id} options 個數`).toBe(
          zh.options.length,
        )
        expect(en.correctIndex, `${zh.id} correctIndex`).toBe(zh.correctIndex)
      }
      if (zh.type === 'true-false' && en.type === 'true-false') {
        expect(en.correct, `${zh.id} correct`).toBe(zh.correct)
      }
    })
  })

  it('英文題庫的題目、選項與解說皆為非空且不含中日韓字元', () => {
    QUESTION_BANK_EN.forEach((q) => {
      const texts = [q.text, q.explanation]
      if (q.type === 'multiple-choice') {
        texts.push(...q.options)
        expect(new Set(q.options).size, `${q.id} 選項不得重複`).toBe(
          q.options.length,
        )
      }
      texts.forEach((value) => {
        expect(value.trim().length, `${q.id} 不得為空`).toBeGreaterThan(0)
        expect(CJK_PATTERN.test(value), `${q.id} 含中日韓字元：${value}`).toBe(
          false,
        )
      })
    })
  })

  it('英文題庫 serve-04 同樣反映廢除 Let serve 的新規', () => {
    const question = QUESTION_BANK_EN.find((q) => q.id === 'serve-04')
    expect(question).toBeDefined()

    const combined = `${question!.text}${question!.explanation}`
    expect(combined).toMatch(/let serve/i)
    expect(combined).toMatch(/eliminated|no longer/i)
  })
})
