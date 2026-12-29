# Design: add-paddle-size-helper

## Context

- 指南的規格段落已有量法（掌心中間橫紋到無名指指尖）、三個尺寸與「拿不定時選較小的」；重量表以 207 與 238 公克分三級。

## Goals

- 量完手掌，馬上知道買哪個尺寸。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：取不超過手掌長度的最大尺寸

介於兩個尺寸之間時選小的，與指南、Pickleball Central 的建議相同，理由是可以纏握把皮加粗，不能縮小。比最小的還小就給最小的；比最大的還大就給最大的。公分取到小數一位，與一般尺的刻度相同。

### D2：重量分級沿用指南

各家的界線不同（Pickleball Central 以 7.9～8.2 盎司為中等，Academy 為 7.4～8.2），所以沿用本站指南的 207／238 公克，由單元測試比對兩邊相同，避免同一個網站兩種說法。

### D3：只保存正在輸入的那一格

盎司與公克由同一個值換算。若兩格各自保存，來回換算會越差越多，輸入到一半的「8.」也會被改寫。

### D4：身高只當參考

對照表的身高取自 Pickleball Central 與 Academy 相同的分段（5 呎 2 吋以下、5 呎 3 吋～5 呎 8 吋、5 呎 9 吋以上），換成公分後取整數。頁面寫明以量手為準。

### D5：不合理的數字

手掌 7～15 公分、球拍 140～400 公克以外，請使用者再量一次或確認單位。400 公克是指南中木質拍的上限。

## 文案

| key | zh-TW | en |
|---|---|---|
| `paddleSize.metaTitle` | 匹克球拍握把尺寸與重量換算：公分、公克 \| 匹克球指南 | Pickleball Grip Size and Paddle Weight Converter \| Pickleball Guide |
| `paddleSize.metaDescription` | 量一下手掌，就知道該買 4 吋、4.25 吋還是 4.5 吋的握把。盎司和公克也能互換，看出是輕拍還是重拍。 | Measure your hand to find your grip size: 4, 4.25, or 4.5 inches. Convert ounces and grams to see if a paddle is light or heavy. |
| `paddleSize.heading` | 握把與重量換算 | Grip Size and Paddle Weight |
| `paddleSize.intro` | 球拍規格多半寫英吋和盎司。在這裡輸入公分和公克，就看得懂。 | Find the grip that fits your hand, and see where a paddle's weight falls. |
| `paddleSize.entryLink` | 量手掌，換算握把尺寸和球拍重量 | Measure your hand and convert paddle weight |
| `paddleSize.gripTitle` | 握把尺寸 | Grip size |
| `paddleSize.gripHow` | 張開慣用手，從掌心中間那條橫紋，量到無名指指尖。 | Open your dominant hand. Measure from the middle crease of your palm to the tip of your ring finger. |
| `paddleSize.handLength` | 量到幾公分 | Length in cm |
| `paddleSize.gripResult` | 選 {inches} 吋（{cm} 公分） | Get a {inches}-inch grip ({cm} cm) |
| `paddleSize.gripBetween` | 介於兩個尺寸之間時選小的，不夠粗再纏握把皮。 | Between sizes, go smaller. You can always build it up with an overgrip. |
| `paddleSize.gripSmallest` | 比最小的常見尺寸還小，選最小的就好。 | That's under the smallest common size, so go with the smallest. |
| `paddleSize.gripInvalid` | 手掌長度多半在 {min} 到 {max} 公分之間，再量一次看看。 | Most hands measure {min} to {max} cm. Try measuring again. |
| `paddleSize.gripTable` | 常見握把尺寸 | Common grip sizes |
| `paddleSize.sizeHeader` | 尺寸 | Size |
| `paddleSize.handHeader` | 量到的長度 | Hand length |
| `paddleSize.heightHeader` | 沒有尺時看身高 | No ruler? Use your height |
| `paddleSize.inchValue` | {inches} 吋 | {inches} in |
| `paddleSize.handUnder` | 不到 {to} 公分 | Under {to} cm |
| `paddleSize.handRange` | {from} 到 {to} 公分 | {from} to {to} cm |
| `paddleSize.handOver` | {from} 公分以上 | {from} cm or more |
| `paddleSize.heightSmall` | 158 公分以下 | Up to 158 cm (5 ft 2 in) |
| `paddleSize.heightMedium` | 159 到 174 公分 | 159 to 174 cm |
| `paddleSize.heightLarge` | 175 公分以上 | 175 cm (5 ft 9 in) or more |
| `paddleSize.heightNote` | 身高只是粗略的參考，還是以量手為準。 | Height is only a rough guide. Your hand measurement is more reliable. |
| `paddleSize.weightTitle` | 球拍重量 | Paddle weight |
| `paddleSize.weightHow` | 填其中一格，另一格會自動換算。 | Fill in either box and the other one updates. |
| `paddleSize.ounces` | 盎司（oz） | Ounces (oz) |
| `paddleSize.grams` | 公克（g） | Grams (g) |
| `paddleSize.light` | 輕拍：揮起來快、好控制，力量比較小。 | Light: quick and easy to control, with less power. |
| `paddleSize.medium` | 中等重量：力量和控制都有，新手先從這裡選。 | Midweight: a balance of power and control. Start here if you're new. |
| `paddleSize.heavy` | 重拍：力量大，反應比較慢，手肘的負擔也比較大。 | Heavy: more power, but slower to react and harder on your elbow. |
| `paddleSize.weightInvalid` | 球拍多半在 {min} 到 {max} 公克之間，再確認一下數字。 | Most paddles weigh {min} to {max} g. Check the number. |
| `paddleSize.specsLink` | 看重量、握把和拍面怎麼選 | How to choose weight, grip, and shape |
| `tools.paddleSize.name` | 握把與重量換算 | Paddle size converter |
| `tools.paddleSize.text` | 量手掌換算握把尺寸，盎司和公克也能互換。 | Find your grip size, and convert ounces and grams. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 盎司／公克 | ounce (oz)／gram (g) |
| 輕拍／中等重量／重拍 | light／midweight／heavy |

## Risks

- [Risk] 量法因人而異，結果只是起點 → Mitigation：說明可以纏握把皮調整；不寫成一定適合。
