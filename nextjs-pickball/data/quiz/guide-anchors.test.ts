import { describe, it, expect } from 'vitest'
import { tocItems } from '@/data/guide/tocItems'
import { tocItemsEn } from '@/data/guide/tocItems.en'
import { QUESTION_BANK } from './questions'
import { QUESTION_BANK_EN } from './questions.en'

// 結果頁「看規則」會連到指南首頁的 `/#<guideAnchor>`，錨點打錯字 tsc 抓不到，改由資料守門測試把關。
describe('題庫的指南錨點', () => {
  it('每一題的指南錨點都存在於兩語系的指南目錄', () => {
    const zhIds = new Set(tocItems.map((item) => item.id))
    const enIds = new Set(tocItemsEn.map((item) => item.id))
    const banks = [
      ['zh-TW', QUESTION_BANK],
      ['en', QUESTION_BANK_EN],
    ] as const

    const violations: string[] = []
    for (const [locale, bank] of banks) {
      for (const question of bank) {
        const anchor: unknown = question.guideAnchor
        const valid =
          typeof anchor === 'string' &&
          anchor.length > 0 &&
          zhIds.has(anchor) &&
          enIds.has(anchor)
        if (!valid) {
          violations.push(`${locale} ${question.id}: ${String(anchor)}`)
        }
      }
    }

    expect(violations).toEqual([])
  })

  it('英文題庫每一題的指南錨點與中文題庫相同', () => {
    QUESTION_BANK.forEach((zh) => {
      // 先確認中文題有值，否則兩邊都是 undefined 時相等比對會空洞通過
      expect(typeof zh.guideAnchor, `${zh.id} 中文題庫的指南錨點型別`).toBe(
        'string',
      )
      expect(zh.guideAnchor.length, `${zh.id} 中文題庫的指南錨點不得為空`).toBeGreaterThan(0)

      const en = QUESTION_BANK_EN.find((q) => q.id === zh.id)
      expect(en, `${zh.id} 英文題庫缺少同 id 的題目`).toBeDefined()
      expect(en!.guideAnchor, `${zh.id} 英文題庫的指南錨點`).toBe(
        zh.guideAnchor,
      )
    })
  })

  it('每一題的指南錨點符合題目與指南段落的對應表', () => {
    const expected: Record<string, string> = {
      'court-01': 'court',
      'court-02': 'kitchen',
      'court-03': 'court',
      'court-04': 'court',
      'serve-01': 'serve',
      'serve-02': 'serve',
      'serve-03': 'serve',
      'serve-04': 'serve',
      'serve-05': 'serve',
      'score-01': 'scoring',
      'score-02': 'scoring',
      'score-03': 'scoring',
      'score-04': 'scoring',
      'foul-01': 'court',
      'foul-02': 'kitchen',
      'foul-03': 'fouls',
      'foul-04': 'serve',
      'foul-05': 'kitchen',
      'equip-01': 'materials',
      'equip-02': 'starter',
      'equip-03': 'specs',
      'equip-04': 'starter',
      'two-bounce-01': 'fouls',
      'two-bounce-02': 'fouls',
      'two-bounce-03': 'fouls',
      'kitchen-01': 'kitchen',
      'kitchen-02': 'kitchen',
      'kitchen-03': 'kitchen',
      'kitchen-04': 'kitchen',
      'serve-06': 'serve',
      'serve-07': 'serve',
      'serve-08': 'serve',
      'serve-09': 'fouls',
      'line-01': 'fouls',
      'line-02': 'fouls',
      'line-03': 'fouls',
      'play-01': 'fouls',
      'play-02': 'fouls',
      'play-03': 'fouls',
      'play-04': 'fouls',
    }

    const actual = Object.fromEntries(
      QUESTION_BANK.map((q) => [q.id, q.guideAnchor]),
    )

    expect(actual).toEqual(expected)
  })
})
