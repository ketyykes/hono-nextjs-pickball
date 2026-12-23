import { describe, it, expect } from 'vitest'
import { QUESTION_BANK, type Question } from './questions'
import { QUESTION_BANK_EN } from './questions.en'

type Lang = 'zh-TW' | 'en'

const BANKS: Record<Lang, readonly Question[]> = {
  'zh-TW': QUESTION_BANK,
  en: QUESTION_BANK_EN,
}

// 找不到題目時直接失敗並帶出 id 與語系，避免斷言對 undefined 靜默通過。
function getQuestion(lang: Lang, id: string): Question {
  const found = BANKS[lang].find((q) => q.id === id)
  if (!found) {
    throw new Error(`找不到題目 ${id}（${lang}）`)
  }
  return found
}

function getMultipleChoice(lang: Lang, id: string) {
  const q = getQuestion(lang, id)
  if (q.type !== 'multiple-choice') {
    throw new Error(`${id}（${lang}）應為單選題`)
  }
  return q
}

function mustInclude(lang: Lang, id: string, field: string, value: string, parts: string[]) {
  parts.forEach((part) => {
    expect(value.includes(part), `${id} ${lang} ${field} 應含「${part}」：${value}`).toBe(true)
  })
}

function mustExclude(lang: Lang, id: string, field: string, value: string, parts: string[]) {
  parts.forEach((part) => {
    expect(value.includes(part), `${id} ${lang} ${field} 不應含「${part}」：${value}`).toBe(false)
  })
}

// 依 USA Pickleball 規則書勘誤的題目（版次見規格）：正向片段須存在、舊的錯誤說法不得回來。
describe('題庫規則勘誤', () => {
  it('court-04 球網兩側高度在邊線處量測', () => {
    const zh = getMultipleChoice('zh-TW', 'court-04')
    mustInclude('zh-TW', 'court-04', '解說', zh.explanation, ['兩側邊線處高度為 36 英吋'])
    mustExclude('zh-TW', 'court-04', '解說', zh.explanation, ['柱子'])

    const en = getMultipleChoice('en', 'court-04')
    mustInclude('en', 'court-04', '解說', en.explanation, ['36 inches (91.44 cm) at the sidelines'])
    mustExclude('en', 'court-04', '解說', en.explanation, ['at the posts'])
  })

  it('serve-05 發球落在 Kitchen 線的結果為失去發球權', () => {
    const zh = getMultipleChoice('zh-TW', 'serve-05')
    expect(zh.options[0], 'serve-05 zh-TW 選項 0').toBe('失誤，失去發球權')
    mustExclude('zh-TW', 'serve-05', '選項 0', zh.options[0], ['換邊'])
    mustInclude('zh-TW', 'serve-05', '解說', zh.explanation, [
      '失去發球權', '單打', '第一發球員', '第二發球員',
    ])

    const en = getMultipleChoice('en', 'serve-05')
    expect(en.options[0], 'serve-05 en 選項 0').toBe('Fault, loss of serve')
    mustInclude('en', 'serve-05', '解說', en.explanation, [
      'loses the serve', 'in singles', 'server 1', 'server 2',
    ])
  })

  it('serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部', () => {
    const zh = getMultipleChoice('zh-TW', 'serve-01')
    mustInclude('zh-TW', 'serve-01', '題目', zh.text, ['凌空發球'])
    mustInclude('zh-TW', 'serve-01', '解說', zh.explanation, [
      '落地發球', '不受這三項限制', '拍頭最高點不得高於手腕關節最高處',
    ])
    mustExclude('zh-TW', 'serve-01', '題目＋解說', zh.text + zh.explanation, [
      '肚臍', '下手式', '擊球點',
    ])

    const en = getMultipleChoice('en', 'serve-01')
    mustInclude('en', 'serve-01', '題目', en.text, ['volley serve'])
    mustInclude('en', 'serve-01', '解說', en.explanation, [
      'drop serve is exempt', 'highest part of the wrist joint',
    ])
    // 英文可能以句首大寫出現（如 Underhand），轉小寫後比對才能維持不分大小寫
    mustExclude('en', 'serve-01', '題目＋解說（不分大小寫）', (en.text + en.explanation).toLowerCase(), [
      'navel', 'underhand',
    ])
  })

  it('serve-02 發球站位只在擊球瞬間判定且延長線本身合法', () => {
    const zh = getQuestion('zh-TW', 'serve-02')
    mustInclude('zh-TW', 'serve-02', '題目', zh.text, ['擊球瞬間'])
    mustInclude('zh-TW', 'serve-02', '解說', zh.explanation, ['著地', '踩在延長線上不算犯規'])
    mustExclude('zh-TW', 'serve-02', '題目＋解說', zh.text + zh.explanation, [
      '直到球被擊出', '延伸線',
    ])

    const en = getQuestion('en', 'serve-02')
    mustInclude('en', 'serve-02', '題目', en.text, ['At the moment the serve is hit'])
    mustInclude('en', 'serve-02', '解說', en.explanation, [
      'on the ground',
      'imaginary extensions of the sideline and centerline',
      'touching an extension itself is legal',
      'may touch the ground outside the imaginary extensions',
    ])
    mustExclude('en', 'serve-02', '題目＋解說', en.text + en.explanation, [
      'until the ball is struck', 'neither foot may be outside',
    ])
  })

  it('score-01 接球方贏得 rally 的結果依單打與雙打發球員而定', () => {
    const zh = getQuestion('zh-TW', 'score-01')
    mustInclude('zh-TW', 'score-01', '解說', zh.explanation, [
      '不得分', '單打', '第一發球員', '第二發球員輸球才換邊',
    ])
    mustExclude('zh-TW', 'score-01', '解說', zh.explanation, ['只會獲得發球權'])

    const en = getQuestion('en', 'score-01')
    mustInclude('en', 'score-01', '解說', en.explanation, [
      'scores nothing', 'in singles', 'server 1', 'only when server 2 loses a rally',
    ])
    mustExclude('en', 'score-01', '解說', en.explanation, ['at most'])
  })

  it('score-03 報分以發球方與接球方稱呼', () => {
    const zh = getQuestion('zh-TW', 'score-03')
    mustInclude('zh-TW', 'score-03', '解說', zh.explanation, ['發球方分數–接球方分數'])
    mustExclude('zh-TW', 'score-03', '解說', zh.explanation, ['我方', '對方'])

    const en = getQuestion('en', 'score-03')
    mustInclude('en', 'score-03', '解說', en.explanation, [
      'serving side score – receiving side score',
    ])
  })

  it('score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2', () => {
    const zh = getQuestion('zh-TW', 'score-04')
    mustInclude('zh-TW', 'score-04', '解說', zh.explanation, [
      '每次換邊後', '依比分應站在右側', '0-0-2', '每局開局時，首發方只有一位發球員',
      // 改前即成立，守住 spec 的換邊條件
      '2 號輸球才換邊',
    ])
    mustExclude('zh-TW', 'score-04', '解說', zh.explanation, [
      '每隊各有 1 號和 2 號發球員', '再失去才換邊',
    ])

    const en = getQuestion('en', 'score-04')
    mustInclude('en', 'score-04', '解說', en.explanation, [
      'After each side out', "according to the team's score", '0-0-2',
      // 改前即成立，守住 spec 的換邊條件
      'when server 2 loses a rally',
    ])
    mustExclude('en', 'score-04', '解說', en.explanation, [
      'Each team has a server 1 and a server 2', 'also loses',
    ])
  })

  it('foul-04 接球方隊友場內場外皆可站', () => {
    const zh = getMultipleChoice('zh-TW', 'foul-04')
    mustInclude('zh-TW', 'foul-04', '選項 0', zh.options[0], ['場外'])
    mustInclude('zh-TW', 'foul-04', '解說', zh.explanation, ['場內場外'])
    mustExclude('zh-TW', 'foul-04', '選項 0＋解說', zh.options[0] + zh.explanation, [
      '場內任何合法位置',
    ])

    const en = getMultipleChoice('en', 'foul-04')
    mustInclude('en', 'foul-04', '選項 0', en.options[0], ['off the court'])
    mustInclude('en', 'foul-04', '解說', en.explanation, ['off the court'])
    mustExclude('en', 'foul-04', '選項 0＋解說', en.options[0] + en.explanation, [
      'Any legal position on the court',
    ])
  })

  // regression guard：勘誤前後皆成立，守住題型、選項數與正解不被動到。
  it('勘誤題目的題型、選項數與正解不變', () => {
    const langs: Lang[] = ['zh-TW', 'en']
    const multipleChoiceIds = ['court-04', 'serve-05', 'serve-01', 'score-01', 'score-04', 'foul-04']
    const trueFalseIds = ['serve-02', 'score-03']
    langs.forEach((lang) => {
      multipleChoiceIds.forEach((id) => {
        const q = getMultipleChoice(lang, id)
        expect(q.options.length, `${id} ${lang} 選項數`).toBe(4)
        expect(q.correctIndex, `${id} ${lang} correctIndex`).toBe(0)
      })
      trueFalseIds.forEach((id) => {
        const q = getQuestion(lang, id)
        expect(q.type, `${id} ${lang} 題型`).toBe('true-false')
        if (q.type === 'true-false') {
          expect(q.correct, `${id} ${lang} correct`).toBe(true)
        }
      })
    })
  })

  // regression guard：核對 two-bounce-03 已是正確說法。
  it('two-bounce-03 兩語系皆說明前兩拍須落地', () => {
    mustInclude('zh-TW', 'two-bounce-03', '解說', getQuestion('zh-TW', 'two-bounce-03').explanation, [
      '前兩拍',
    ])
    mustInclude('en', 'two-bounce-03', '解說', getQuestion('en', 'two-bounce-03').explanation, [
      'the first two shots of every rally',
    ])
  })

  // 正解逐題寫死；條號依據見中文題庫每題的註解。
  it('情境判斷題的正解與兩版規則書一致', () => {
    const expected: [id: string, zh: string | boolean, en: string | boolean][] = [
      ['kitchen-01', false, false],
      ['kitchen-02', '雙腳都踩到廚房外的地面', 'Get both feet on the ground outside the Kitchen'],
      ['kitchen-03', true, true],
      ['kitchen-04', '你犯規', 'It is a fault on you'],
      ['serve-06', '把球往地上丟，讓它彈得更高', 'Throwing the ball down so it bounces higher'],
      ['serve-07', '左側', 'The left side'],
      ['serve-08', false, false],
      ['serve-09', '你們這一隊犯規', 'It is a fault on your team'],
      ['line-01', false, false],
      ['line-02', '界內', 'In'],
      ['line-03', false, false],
      ['play-01', false, false],
      ['play-02', false, false],
      ['play-03', '你犯規', 'It is a fault on you'],
      ['play-04', '你犯規', 'It is a fault on you'],
    ]
    const answerOf = (question: Question) =>
      question.type === 'true-false'
        ? question.correct
        : question.options[question.correctIndex]

    const actual = expected.map(([id]) => [
      id,
      answerOf(getQuestion('zh-TW', id)),
      answerOf(getQuestion('en', id)),
    ])
    expect(actual).toEqual(expected)
  })
})
