export type MultipleChoiceQuestion = {
  id: string
  type: 'multiple-choice'
  /** 結果頁「看規則」連到的指南段落，值為 `data/guide/tocItems.ts` 的 `id`；由 `guide-anchors.test.ts` 守住。 */
  guideAnchor: string
  text: string
  options: string[]
  correctIndex: number
  explanation: string
}

export type TrueFalseQuestion = {
  id: string
  type: 'true-false'
  /** 結果頁「看規則」連到的指南段落，值為 `data/guide/tocItems.ts` 的 `id`；由 `guide-anchors.test.ts` 守住。 */
  guideAnchor: string
  text: string
  /** `true` 代表題目敘述正確（洗牌後 shuffledCorrectIndex = 0），`false` 代表敘述錯誤（shuffledCorrectIndex = 1）。 */
  correct: boolean
  explanation: string
}

export type Question = MultipleChoiceQuestion | TrueFalseQuestion

/**
 * 洗牌後的題目。
 * - `multiple-choice`：選項已 Fisher-Yates 洗牌，`shuffledCorrectIndex` 為洗牌後正確選項的索引。
 * - `true-false`：選項固定為 `["正確", "錯誤"]`（index 0 / 1），`shuffledCorrectIndex` 為 0（答案為正確）或 1（答案為錯誤）。
 */
export type ShuffledQuestion = (
  | Omit<MultipleChoiceQuestion, 'correctIndex'>
  | TrueFalseQuestion
) & { shuffledCorrectIndex: number }

export const QUESTION_BANK: readonly Question[] = [
  // 球場規則（4 題）
  {
    id: 'court-01',
    type: 'multiple-choice',
    guideAnchor: 'court',
    text: '標準匹克球場（雙打）的尺寸是？',
    options: [
      '6.1 公尺 × 13.4 公尺',
      '7 公尺 × 14 公尺',
      '5.5 公尺 × 12 公尺',
      '6 公尺 × 14.6 公尺',
    ],
    correctIndex: 0,
    explanation:
      '標準匹克球場為 20 英尺 × 44 英尺，約合 6.1 公尺 × 13.4 公尺，與羽球場尺寸相近。',
  },
  {
    id: 'court-02',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: '非截擊區（Kitchen）從網子往後延伸多少距離？',
    options: [
      '2.13 公尺（7 英尺）',
      '1.83 公尺（6 英尺）',
      '2.5 公尺',
      '3 公尺',
    ],
    correctIndex: 0,
    explanation:
      'Kitchen（非截擊區）從網子向兩側各延伸 7 英尺（約 2.13 公尺），是匹克球場最關鍵的戰略區域。',
  },
  {
    id: 'court-03',
    type: 'true-false',
    guideAnchor: 'court',
    text: '匹克球單打與雙打使用相同尺寸的場地。',
    correct: true,
    explanation:
      '匹克球單打和雙打都在同一塊 20×44 英尺的場地進行，與網球不同，沒有另外的單打邊線。',
  },
  {
    id: 'court-04',
    type: 'multiple-choice',
    guideAnchor: 'court',
    text: '匹克球網的中心高度是多少？',
    options: [
      '86 公分（34 英吋）',
      '91.44 公分（36 英吋）',
      '80 公分（31.5 英吋）',
      '100 公分（39 英吋）',
    ],
    correctIndex: 0,
    explanation:
      '球網中心高度為 34 英吋（約 86 公分），兩側邊線處高度為 36 英吋（91.44 公分），中間稍低。',
  },
  // 發球規則（5 題）
  {
    id: 'serve-01',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '以凌空發球（球未落地就擊球）發球時，擊球瞬間球不得高於身體哪個部位？',
    options: ['腰部', '肩膀', '胸部', '手肘'],
    correctIndex: 0,
    explanation:
      '凌空發球擊球瞬間，球不得高於腰部，球拍也須呈明顯的向上弧線，拍頭最高點不得高於手腕關節最高處；落地發球（Drop Serve）不受這三項限制。',
  },
  {
    id: 'serve-02',
    type: 'true-false',
    guideAnchor: 'serve',
    text: '發球擊球瞬間，發球員的雙腳都不得踩到底線或場內。',
    correct: true,
    explanation:
      '擊球瞬間至少一腳須在底線後方著地，雙腳都不得觸及底線或場內，也不得踩到邊線與中線延長線以外（踩在延長線上不算犯規）。',
  },
  {
    id: 'serve-03',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '發球應落在哪個區域才算有效？',
    options: [
      '斜對角的發球區（非截擊區以外）',
      '對方場地任意位置',
      '非截擊區（Kitchen）內',
      '底線後方',
    ],
    correctIndex: 0,
    explanation:
      '發球必須落在斜對角的發球區內，且不得落在非截擊區（Kitchen）內或其邊線上。',
  },
  {
    id: 'serve-04',
    type: 'true-false',
    guideAnchor: 'serve',
    text: '依 2021 年後的官方規則，發球時球碰到網頂後落入正確發球區，算有效球，比賽繼續。',
    correct: true,
    explanation:
      'USA Pickleball 自 2021 年 1 月起廢除讓球（Let serve）規則，發球碰網後落入正確區域視為有效球，比賽繼續，不再重新發球。',
  },
  {
    id: 'serve-05',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '發球時球落在非截擊區邊線（Kitchen line）上，算什麼結果？',
    options: ['失誤，失去發球權', '界內，繼續比賽', '讓球，重新發球', '得分'],
    correctIndex: 0,
    explanation:
      '發球落在非截擊區任何邊線上（包括 Kitchen line）都算落入 Kitchen，判發球失誤，發球員失去發球權：單打直接換邊發球；雙打若是第一發球員，改由隊友接著發，第二發球員失誤才換邊發球。',
  },
  // 計分規則（4 題）
  {
    id: 'score-01',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: '在傳統計分制（Traditional Scoring）中，哪一方才能得分？',
    options: ['只有發球方', '只有接球方', '任何一方都可以', '由裁判決定'],
    correctIndex: 0,
    explanation:
      '傳統計分制中，只有發球方能得分。接球方贏得 rally 不得分：單打直接換邊發球；雙打若是第一發球員輸球，改由其隊友發球，第二發球員輸球才換邊發球。',
  },
  {
    id: 'score-02',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: '匹克球比賽通常需要幾分獲勝（且必須領先 2 分）？',
    options: ['11 分', '15 分', '21 分', '9 分'],
    correctIndex: 0,
    explanation:
      '標準比賽以 11 分為目標，且必須比對手至少領先 2 分才算獲勝；部分賽事採 15 或 21 分制。',
  },
  {
    id: 'score-03',
    type: 'true-false',
    guideAnchor: 'scoring',
    text: '雙打比賽中，報分格式為三個數字，例如「5-3-2」。',
    correct: true,
    explanation:
      '雙打報分格式為「發球方分數–接球方分數–發球員編號」，例如「5-3-2」代表發球方 5 分、接球方 3 分、目前是 2 號球員發球。',
  },
  {
    id: 'score-04',
    type: 'multiple-choice',
    guideAnchor: 'scoring',
    text: '雙打比賽報分中，第三個數字代表什麼？',
    options: [
      '發球員編號（1 或 2）',
      '目前打的局數',
      '讓分優勢',
      '換邊次數',
    ],
    correctIndex: 0,
    explanation:
      '第三個數字是發球員編號：每次換邊後，依比分應站在右側的球員為 1 號先發，輸掉 rally 後換隊友（2 號）發，2 號輸球才換邊發球。每局開局時，首發方只有一位發球員（報 0-0-2），輸一球即換邊發球。',
  },
  // 違規與犯規（5 題）
  {
    id: 'foul-01',
    type: 'true-false',
    guideAnchor: 'court',
    text: '球落在邊線（sideline）或底線（baseline）上算界內。',
    correct: true,
    explanation:
      '落在任何界線上的球都算界內（除了發球時落在非截擊區邊線上的特例）。',
  },
  {
    id: 'foul-02',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: '下列哪種行為一定是犯規？',
    options: [
      '在非截擊區（Kitchen）內截擊飛行中的球（Volley）',
      '在底線附近截擊飛行中的球',
      '反手截擊飛行中的球',
      '站在非截擊區內打落地球',
    ],
    correctIndex: 0,
    explanation:
      '在非截擊區內截擊（Volley，球未落地就打）是最常見的違規（Kitchen violation）；但進入 Kitchen 打落地球是合法的。',
  },
  {
    id: 'foul-03',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '比賽中球碰到網頂後落入對方場地界內，算有效球，比賽繼續。',
    correct: true,
    explanation:
      '一般回擊時球碰網後落入對方界內是合法球，比賽繼續進行。',
  },
  {
    id: 'foul-04',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '雙打中，接球方的隊友（非接球員）在比賽開始前可以站在哪裡？',
    options: [
      '己方一側的任何位置（場內場外皆可）',
      '只能站在非截擊區',
      '必須站在底線後方',
      '只能站在自己的發球區',
    ],
    correctIndex: 0,
    explanation:
      '除了發球員與接發球員，其他球員只要站在己方這一側，場內場外任何位置都可以；發球員的站位有嚴格規定（擊球瞬間須在底線後方）。',
  },
  {
    id: 'foul-05',
    type: 'true-false',
    guideAnchor: 'kitchen',
    text: '球員的腳踩進非截擊區，不論是否截擊都算犯規。',
    correct: false,
    explanation:
      '只有在截擊（Volley）時踩入或觸碰非截擊區才犯規；非截擊時進入 Kitchen 完全合法，例如打落地球時可以走進去。',
  },
  // 球拍與器材（4 題）
  {
    id: 'equip-01',
    type: 'multiple-choice',
    guideAnchor: 'materials',
    text: '與玻璃纖維球拍相比，碳纖維球拍的特性是？',
    options: [
      '更硬、觸感更有控制感',
      '更軟、彈性更好、球速更快',
      '更重、更耐用',
      '更便宜、適合初學者',
    ],
    correctIndex: 0,
    explanation:
      '碳纖維面板較玻纖更硬、更薄，提供更精準的控球感與落點；玻纖較軟，擊球時更有彈力與爆發力。',
  },
  {
    id: 'equip-02',
    type: 'true-false',
    guideAnchor: 'starter',
    text: '匹克球是中空且帶有孔洞的塑膠球。',
    correct: true,
    explanation:
      '匹克球為中空硬質塑膠球，表面有 26–40 個圓形孔洞，外型類似有孔洞的高爾夫球但尺寸更大。',
  },
  {
    id: 'equip-03',
    type: 'multiple-choice',
    guideAnchor: 'specs',
    text: '依 USA Pickleball 規定，球拍的長度加上寬度總和上限是？',
    options: [
      '60.96 公分（24 英吋）',
      '55 公分（21.7 英吋）',
      '65 公分（25.6 英吋）',
      '70 公分（27.6 英吋）',
    ],
    correctIndex: 0,
    explanation:
      'USA Pickleball 規定球拍長度加寬度不得超過 24 英吋（60.96 公分），長度上限單獨為 17 英吋（43.18 公分）。',
  },
  {
    id: 'equip-04',
    type: 'true-false',
    guideAnchor: 'starter',
    text: '室外球的孔洞比室內球更小、數量更多，以增加抗風性。',
    correct: true,
    explanation:
      '室外球孔洞較小且較多，減少空氣阻力與風的影響；室內球孔洞較大、球體較軟，適合在木質地板室內場地使用。',
  },
  // 兩跳規則（3 題）
  {
    id: 'two-bounce-01',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '發球後，接球方必須讓球先落地再擊球，不可直接截擊。',
    correct: true,
    explanation:
      '兩跳規則（Two-Bounce Rule）規定：發球後接球方必須讓球落地後才能擊球，這是強制規定。',
  },
  {
    id: 'two-bounce-02',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '兩跳規則只約束接球方，發球方在接到回球時可以直接截擊。',
    correct: false,
    explanation:
      '兩跳規則約束雙方：接球方必須讓發球落地，發球方也必須讓回球落地後才能擊球，之後雙方才可自由截擊。',
  },
  {
    id: 'two-bounce-03',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: '兩跳規則（Two-Bounce Rule）的正確說明是？',
    options: [
      '發球後，接球方與發球方各須讓球落地一次，之後才可截擊',
      '比賽中每一球都必須讓它彈跳兩次才能擊打',
      '只有發球時適用，後續回球不受限制',
      '接球方須讓球彈跳兩次後才能回擊',
    ],
    correctIndex: 0,
    explanation:
      '兩跳規則確保前兩拍必須是落地球：接球方先讓發球落地，發球方再讓回球落地，之後雙方均可截擊。',
  },
  // 廚房情境（4 題）
  {
    // 2027 規則書 11.A.2
    id: 'kitchen-01',
    type: 'true-false',
    guideAnchor: 'kitchen',
    text: '你在廚房（非截擊區）外截擊，球在對方場內彈了兩次之後，你才被衝力帶進廚房。這樣合法。',
    correct: false,
    explanation:
      '截擊的衝力把你帶進廚房，就算這一球已經結束，仍然是犯規。',
  },
  {
    // 2027 規則書 11.A.3
    id: 'kitchen-02',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: '你剛踩進廚房（非截擊區）打了一顆落地球，接著想截擊。你要先做到什麼？',
    options: [
      '雙腳都踩到廚房外的地面',
      '一隻腳踩到廚房外的地面',
      '從廚房裡跳起來，在空中截擊',
      '退到底線後方',
    ],
    correctIndex: 0,
    explanation:
      '碰過廚房以後，雙腳都要完全踩到廚房外的地面才能截擊。從廚房裡跳起來在空中打，也是犯規。',
  },
  {
    // 2027 規則書 3.A.4.c、11.A
    id: 'kitchen-03',
    type: 'true-false',
    guideAnchor: 'kitchen',
    text: '球過網後，你站在廚房（非截擊區）外，把球拍伸到廚房上方截擊。從頭到尾都沒有碰到廚房，這樣合法。',
    correct: true,
    explanation:
      '廚房只算地面，不包括上方的空間。只要你和身上、手上的東西都沒有碰到廚房，就可以伸過去打。',
  },
  {
    // 2027 規則書 10.J、11.A.1
    id: 'kitchen-04',
    type: 'multiple-choice',
    guideAnchor: 'kitchen',
    text: '你在廚房（非截擊區）外截擊，帽子因為這個動作掉進廚房。結果是？',
    options: [
      '你犯規',
      '繼續打',
      '重打這一球',
      '帽子有碰到球才算犯規',
    ],
    correctIndex: 0,
    explanation:
      '截擊時，身上或手上的東西掉進廚房，和自己踩進去一樣是犯規，帽子、太陽眼鏡和球拍都算。',
  },
  // 發球與站位情境（4 題）
  {
    // 2027 規則書 7.C.3、7.D
    id: 'serve-06',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '用落地發球（Drop Serve）時，下列哪一種做法是犯規？',
    options: [
      '把球用力往地上丟',
      '讓球彈兩次以上再打',
      '用反手打',
      '在高於腰部的位置擊球',
    ],
    correctIndex: 0,
    explanation:
      '落地發球要讓球自然落下，不能往下丟，也不能往上拋。球彈幾次都可以，正手、反手都行，也沒有腰部高度的限制。',
  },
  {
    // 2027 規則書 5.A.1
    id: 'serve-07',
    type: 'multiple-choice',
    guideAnchor: 'serve',
    text: '單打時你的分數是 7 分，輪到你發球。你要從哪一邊發？',
    options: [
      '左側',
      '右側',
      '兩側都可以',
      '看對手站在哪一側',
    ],
    correctIndex: 0,
    explanation:
      '單打看發球員自己的分數：0 和偶數從右側發，奇數從左側發。',
  },
  {
    // 2027 規則書 4.A、5.B.3、5.B.5
    id: 'serve-08',
    type: 'true-false',
    guideAnchor: 'serve',
    text: '傳統計分制（只有發球方能得分）的雙打中，接球方贏了這一球，兩位隊友就要互換左右位置。',
    correct: false,
    explanation:
      '發球方得分後，發球的這一隊才互換左右。接球方贏球沒有得分，下一球的站位不變。',
  },
  {
    // 2027 規則書 7.E.5
    id: 'serve-09',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: '雙打時，對方發的球還沒落地，就打到你的搭檔。結果是？',
    options: [
      '你們這一隊犯規',
      '發球方犯規',
      '重新發球',
      '繼續打',
    ],
    correctIndex: 0,
    explanation:
      '發球落地前碰到接球方任何一人，或他們身上、手上的東西，都是接球方犯規。就算這一球看起來會出界也一樣，所以要閃開。',
  },
  // 界內外判定（3 題）
  {
    // 2027 規則書 8.E、8.F
    id: 'line-01',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '沒有裁判時，看不清楚球有沒有壓線，可以先喊出界。',
    correct: false,
    explanation:
      '要清楚看到球和線之間有空隙，才能喊出界。沒有把握，就算界內。發球例外：碰到廚房線就是出界。',
  },
  {
    // 2027 規則書 8.I
    id: 'line-02',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: '雙打沒有裁判時，球落在你們這一邊，你喊出界，搭檔說界內。這一球怎麼算？',
    options: [
      '界內',
      '出界',
      '重打這一球',
      '由對手決定',
    ],
    correctIndex: 0,
    explanation:
      '同一隊的說法不一致時，這一隊的判定就是界內。',
  },
  {
    // 2027 規則書 8.G.1、8.G.4
    id: 'line-03',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '球還在空中，搭檔就喊「出界」。這一球算出界，可以停下來。',
    correct: false,
    explanation:
      '球落地前喊的是搭檔之間的提醒，不是判定，要繼續打。球落地後馬上喊出界，才算判定。',
  },
  // 來回中的情境（4 題）
  {
    // 2027 規則書 10.C.3
    id: 'play-01',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '來回對打時（不是發球），球打到你正握著球拍的手指。這樣算犯規。',
    correct: false,
    explanation:
      '發球以外，球打到握拍那隻手的手掌、手背或手指，都可以繼續打。打到手腕、手臂或身體其他部位，才是犯規。',
  },
  {
    // 2027 規則書 13.C、13.D、13.E
    id: 'play-02',
    type: 'true-false',
    guideAnchor: 'fouls',
    text: '回擊時，球從網柱外側繞過去，沒有經過網子上方，但落在對方場內。這樣算犯規。',
    correct: false,
    explanation:
      '球可以從網柱外側打回去，不一定要經過網子上方。從網子下面，或網子和網柱之間穿過去，才是犯規。',
  },
  {
    // 2027 規則書 10.C.3
    id: 'play-03',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: '你站在底線後方，對手回擊的球眼看就要出界，卻在落地前打到你的腳。結果是？',
    options: [
      '你犯規',
      '對手犯規',
      '重打這一球',
      '繼續打',
    ],
    correctIndex: 0,
    explanation:
      '球落地前碰到你的身體（握拍的手除外），就是你犯規，不論你站在場內還是場外。看起來會出界的球，要讓它落地。',
  },
  {
    // 2027 規則書 9.B.1、13.G.1
    id: 'play-04',
    type: 'multiple-choice',
    guideAnchor: 'fouls',
    text: '你在網前截擊，球在對方場內彈了兩次之後，你的球拍才碰到網子。結果是？',
    options: [
      '你贏了這一球',
      '你犯規',
      '重打這一球',
      '由對手決定要不要重打',
    ],
    correctIndex: 0,
    explanation:
      '球彈第二次時，這一球就結束了，之後碰到網子沒有關係。球還在進行時，你的身體、球拍或衣物碰到網子或網柱，才是犯規。',
  },
]
