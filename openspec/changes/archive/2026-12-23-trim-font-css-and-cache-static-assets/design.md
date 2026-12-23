# Design: trim-font-css-and-cache-static-assets

## Context

propose 時（2026-12-23，`pre-develop@a33a5dfc`）逐項查證的現況：

| 項目 | 查證結果 | 來源 |
|---|---|---|
| Noto Sans TC 的宣告 | `weight` 為 `["300","400","500","700","900"]` | `nextjs-pickball/app/fonts.ts` |
| 字型 CSS 大小 | `0szdkhgo4zesy.css` 514,721 bytes，gzip（level 9）186,055；540 條 Noto Sans TC＋1 條 Fallback | 既有 `nextjs-pickball/.open-next/assets`，以下方「量測腳本」實測 |
| 字型檔 | 540 條只指向 108 個不同的 woff2 | 同上 |
| 載入範圍 | 21 個預產頁快取檔中 20 個引用這份 CSS（含中英文） | `.open-next/cache/**/*.cache` |
| Google 的回應 | `wght@100..900` 回 108 條、`font-weight: 100 900`；`wght@300;400;500;700;900` 回 540 條；兩者的 woff2 網址集合逐字相同 | 以 next/font 組出的兩個 css2 網址實際請求 |
| next/font 支援 | Noto Sans TC 與 Outfit 都有 `variable`（wght 100～900），Bebas Neue 只有 400；`weight: "variable"` 與省略 `weight` 走同一條路 | `next@16.2.9` 的 `font-data.json`、`validate-google-font-function-call.js`、`get-font-axes.js`。後兩者是 webpack 版載入器；本專案的 build 走 Turbopack，由 swc 原生模組處理（模組內可見相同的 `variable` 檢查訊息），實際結果以 C1 為準 |
| 靜態檔標頭 | `public/` 只有 6 個 svg，沒有 `_headers`；Workers 靜態資源預設 `public, max-age=0, must-revalidate` | `nextjs-pickball/public/`、miniflare 的 `assets.worker.js` |
| `_headers` 的處理 | OpenNext 把 `public/*` 整個複製到 `.open-next/assets`；wrangler 與 miniflare 讀取其中的 `_headers`，同名標頭以規則值取代預設值，檔案本身不會被當成靜態資源提供 | `@opennextjs/aws` `createAssets.js`、`wrangler@4.99.0`、miniflare `attachCustomHeaders` |
| Worker 先後 | `wrangler.jsonc` 沒有設 `run_worker_first`，靜態資源先於 Worker 回應，`_headers` 有效；Worker 產生的回應不套用 `_headers` | `nextjs-pickball/wrangler.jsonc`、OpenNext 與 Cloudflare 文件（Context7） |
| `/_next/static/` 內容 | chunks 與 media 檔名皆帶雜湊；另有 `<build ID>/` 下 3 個 manifest，路徑隨每次建置改變 | 既有建置產物 |

factCheck 全部仍成立。查證時另發現研究沒有提到的一點：`font-semibold` 的外觀會變（D2）。

正式站的回應標頭沒有實測。

## Goals

- 每個 Noto Sans TC 字型檔只宣告一次，字型 CSS 變小，下載的字型檔不變。
- `/_next/static/*` 回訪時不必重新驗證。
- 除 D2 所列的 600 字重外，畫面不變。

## Non-Goals

- 不更換字型家族，不改字級、版面或任何元件的 class。
- 不把字型檔改為自行存放於 repo，不改 `display`、`subsets`、`preload`。
- 不調整 HTML、API、`icon.svg` 與 `public/` 其他檔案的快取。
- 不刪除 `public/` 內沒有使用的 svg。

## Decisions

### Decision: D1 — Noto Sans TC 以 `weight: "variable"` 載入

**Choice**: `nextjs-pickball/app/fonts.ts` 只改一行，並補一段說明原因的註解。定稿：

```ts
// 主文本字型：繁體中文（需啟用 latin subset 作為 fallback）
// 用可變字重而不列出固定字重：Google 對每個字重都回傳同一批字型檔，
// 列出 5 個字重只會讓每個檔案重複宣告 5 次 @font-face
export const notoSansTc = Noto_Sans_TC({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-noto-sans-tc",
  display: "swap",
});
```

**Rationale**: 兩種寫法拿到的字型檔相同，差別只在宣告次數。寫出 `"variable"` 能讓下一個改這個檔的人看到這是刻意的選擇。

**Alternatives considered**:
- 省略 `weight`：效果相同，但看起來像漏寫，容易被補回字重陣列。
- 減少字重數量（例如只留 400、700）：CSS 仍有兩份重複，還會改變 300、500、900 的外觀。
- 只在英文頁不載入中文字型：需要依語系拆分字型模組，`global-not-found` 共用外殼也要跟著改，超出範圍。

### Decision: D2 — 接受 `font-semibold` 由 700 變成真正的 600

**Choice**: 不做任何補償。以內文字型呈現的 `font-semibold` 共 35 處、23 個元件檔（卡片標題、對話框標題、題幹、球員姓名等）會略細。

**Rationale**:
- 300、400、500、700、900 不受影響：字型檔本來就是可變字型，宣告 `font-weight: 700` 與宣告 `100 900` 後要求 700，套用的都是 wght 700。以 C3 截圖確認。
- 600 目前沒有宣告，瀏覽器依字重比對規則往較粗的方向找，實際用的是 700。改後才是 class 原本寫的粗細。C3 同時判定這一點：New 的 600 與 700 必須不同，Old 的 600 與 700 必須相同。
- 版面風險低：以 fontTools 量測同一批字型檔，95 個 ASCII 字元總寬 600 為 53,191、700 為 54,138（單位 1/1000 em）；只有 `/` 與 `\` 在 600 時寬 2 個單位，其餘都不變或較窄。抽查的一個中文分片（112 字）沒有任何字變寬。原本放得下的文字不會因此溢出，換行位置可能略有不同。
- 計分板大數字使用 Bebas Neue、影片比分條使用 `sans-serif`，都不受影響；`font-extrabold`（800）只出現在 Outfit 文字上。

**Alternatives considered**:
- 在 `globals.css` 把 `--font-weight-semibold` 設為 700：可維持內文外觀，但會讓看板頁已正確顯示為 600 的 Outfit 標題變粗，也讓 class 名稱與實際不符。
- 把 35 處改成 `font-bold`：改 23 個檔只為保留一個原本就不是刻意的結果。

### Decision: D3 — Outfit 與 Bebas Neue 不動

**Choice**: `outfit`、`bebasNeue` 的設定原樣保留。

**Rationale**: 以既有建置產物模擬 Outfit 改為可變字重：CSS 由 84,963 減為 81,776 bytes，gzip 由 15,666 減為 15,600，只差 66 bytes。研究的條件是「量測確認有減少才一併改」，這個差距沒有實際效益。Bebas Neue 沒有可變字重。

**Alternatives considered**:
- 為了寫法一致一併修改：多一個需要驗證外觀的字型，換不到可感受的差異。

### Decision: D4 — 以 `public/_headers` 設定長效快取，只含一條規則

**Choice**: 新增 `nextjs-pickball/public/_headers`（LF、UTF-8、檔尾換行），全文：

```
# Workers 靜態資源預設為 max-age=0, must-revalidate，回訪時每個檔都要重新驗證。
# /_next/static/ 的路徑帶內容雜湊或 build ID，同一網址的內容不會變，可以長效快取。
# 這裡不適用 next.config.ts 的 headers：靜態資源在 Worker 之前就回應了。
/_next/static/*
  Cache-Control: public,max-age=31536000,immutable
```

`nextjs-pickball/CLAUDE.md` 改兩處：

1. 「Cloudflare Workers 部署（OpenNext）」節，在 `wrangler.jsonc` 一條之前加入：

   ```
   - `public/_headers` — 只對 `/_next/static/*` 設 `Cache-Control: public,max-age=31536000,immutable`（預設為每次重新驗證；`next.config.ts` 的 `headers` 不會套用到靜態資源）。`public/` 其他檔案檔名不帶雜湊，**不得**納入。dev server 與 E2E 驗不到，以 `pnpm preview` 確認：`curl -s -o /dev/null -D - <preview 網址>/_next/static/<檔名>` 的 `Cache-Control` 含 `immutable`，`/icon.svg` 不含
   ```

2. 「專案規範提醒」最後一條「新增字型時於 `app/fonts.ts` …取用」句尾加上：

   ```
   ；有可變字重的中文字型用 `weight: "variable"`，不要列出多個固定字重（同一批字型檔會被重複宣告，字型 CSS 變大數倍）
   ```

**Rationale**: 規則內容與 OpenNext 官方文件、`opennextjs-cloudflare migrate` 產生的內容相同，也與 `next start` 對 `/_next/static` 的預設值一致。部署時舊頁面請求已不存在的舊檔，回應由 Worker 產生，不會套用這條規則，因此不會把 404 快取一年。

**Alternatives considered**:
- `next.config.ts` 的 `headers`：對 Workers 靜態資源無效。
- `run_worker_first`：每個靜態檔請求都會執行 Worker 並計費，且 `_headers` 反而失效。
- 一併讓 `icon.svg` 快取較久：檔名不帶雜湊，更新後使用者會看到舊圖。

### Decision: D5 — spec 以 ADDED 表達字重規則

**Choice**: `pickleball-guide-page` 新增一條 Requirement，不改既有的「字型保留三套…」。

**Rationale**: 既有條目沒有規定字重，內容仍全部成立。它的本文已 497 字元，加入字重規則會超過 500 字元，`--strict` 會多一個 WARNING。

**Alternatives considered**:
- MODIFIED 並精簡原文：要改寫與本 change 無關的句子。

### Decision: D6 — 測試方式

**Choice**: 兩個新的單元測試檔，共 4 個 it；縮排用 tab、雙引號、分號，與同層測試一致。

`nextjs-pickball/app/fonts.test.ts`：

```ts
import { describe, expect, it, vi } from "vitest";

// next/font/google 的函式由 Next 在編譯時轉換，單元測試中沒有實作；
// 替身直接回傳載入選項，讓測試檢查選項內容
vi.mock("next/font/google", () => {
	const returnOptions = (options: unknown) => options;
	return {
		Noto_Sans_TC: returnOptions,
		Bebas_Neue: returnOptions,
		Outfit: returnOptions,
	};
});

import { bebasNeue, notoSansTc, outfit } from "./fonts";

describe("字型載入設定", () => {
	it("中文字型以單一可變字重載入", () => {
		expect(notoSansTc).toMatchObject({ weight: "variable" });
	});

	it("三套字型的 CSS 變數名稱、字集與顯示方式不變", () => {
		const shared = { subsets: ["latin"], display: "swap" };
		expect(notoSansTc).toMatchObject({ ...shared, variable: "--font-noto-sans-tc" });
		expect(bebasNeue).toMatchObject({ ...shared, variable: "--font-bebas-neue" });
		expect(outfit).toMatchObject({ ...shared, variable: "--font-outfit" });
	});
});
```

`nextjs-pickball/static-asset-headers.test.ts`（放在 workspace 根目錄，與 `open-next.config.test.ts` 同層；不可放進 `public/`，會被部署出去）：

```ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LONG_TERM_CACHE = "public,max-age=31536000,immutable";

/** 讀出 `_headers` 各路徑的 Cache-Control：不縮排的行是路徑，其下縮排的行是標頭。 */
function readCacheControlByPath(): Map<string, string> {
	const text = readFileSync(join(process.cwd(), "public", "_headers"), "utf-8");
	const cacheControlByPath = new Map<string, string>();
	let currentPath = "";
	for (const line of text.split("\n")) {
		const content = line.trim();
		if (content === "" || content.startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			currentPath = content;
			continue;
		}
		const separator = content.indexOf(":");
		if (content.slice(0, separator).toLowerCase() === "cache-control") {
			cacheControlByPath.set(currentPath, content.slice(separator + 1).trim());
		}
	}
	return cacheControlByPath;
}

describe("靜態資源的快取標頭", () => {
	it("帶雜湊的建置檔設為快取一年且不重新驗證", () => {
		expect(readCacheControlByPath().get("/_next/static/*")).toBe(LONG_TERM_CACHE);
	});

	it("長效快取只套用到 /_next/static/ 的檔案", () => {
		// 比對全部規則而不只篩選 immutable：其他路徑只設很長的 max-age，舊內容一樣無法收回
		expect([...readCacheControlByPath()]).toEqual([["/_next/static/*", LONG_TERM_CACHE]]);
	});
});
```

**Rationale**: 單元測試守住原始碼的設定；建置結果與實際標頭只有 build 與 `preview` 看得到，以指令驗收 C1～C3 確認。

**Alternatives considered**:
- 在單元測試呼叫 next/font 的載入器或 wrangler 的解析器：前者要連網，後者打包在 wrangler 內部，不是可匯入的公開 API。
- 新增 E2E：E2E 跑 `next dev`，不經 Workers 靜態資源。

## 量測腳本

兩支腳本都不進 repo，由 coordinator 存到 `~/pickball-e2e-resume/`。

**`font-css.py`（C1）**：`python3 -I font-css.py <assets 目錄>`。propose 時已對既有產物執行，結果為 exit 1（540 條／108 檔），即改前基線。

```python
import collections, glob, gzip, re, sys
faces, urls = collections.Counter(), collections.defaultdict(set)
weights = collections.defaultdict(set)
for path in sorted(glob.glob(sys.argv[1] + "/_next/static/chunks/*.css")):
    raw = open(path, "rb").read()
    print(path.rsplit("/", 1)[1], len(raw), "bytes, gzip", len(gzip.compress(raw, 9)))
    for body in re.findall(r"@font-face\{(.*?)\}", raw.decode(), re.S):
        family = re.search(r"font-family:([^;]+)", body).group(1).strip("\"'")
        if family.endswith("Fallback"):
            continue
        faces[family] += 1
        urls[family].update(re.findall(r"url\(([^)]+)\)", body))
        weights[family].add(re.search(r"font-weight:([^;]+)", body).group(1))
for family in faces:
    print(family, "faces", faces[family], "files", len(urls[family]), sorted(weights[family]))
noto = "Noto Sans TC"
sys.exit(0 if 0 < faces[noto] == len(urls[noto]) and weights[noto] == {"100 900"} else 1)
```

**`font-weight-check.cjs`（C3）**：在 preview 運作時執行。propose 時只做過語法檢查與 CSS 解析，**沒有以瀏覽器執行過**；若因腳本本身出錯，由 coordinator 修腳本並記錄，不改產品程式碼遷就。

```js
// 用法：node font-weight-check.cjs <前端目錄> <preview 網址> <輸出目錄>
// 同一頁以同一批字型檔宣告兩次：Old 為逐一列出固定字重，New 為 100 900 的範圍
// 已宣告的字重兩者須相同；600 在 New 須與 700 不同、在 Old 須與 700 相同（也證明字型有載入且字重有作用）
const [, , web, origin, out] = process.argv;
const { chromium, webkit } = require(`${web}/node_modules/@playwright/test`);
const DECLARED = [300, 400, 500, 700, 900];
const SAMPLE = "匹克球規則 廚房區 0123456789 Pickleball";

async function readFaces(request) {
  const html = await (await request.get(`${origin}/`)).text();
  const hrefs = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((match) => match[1]);
  let css = "";
  for (const href of hrefs) css += await (await request.get(origin + href)).text();
  return (css.match(/@font-face\{[^}]*\}/g) ?? [])
    .filter((face) => /font-family:["']?Noto Sans TC["']?;/.test(face))
    .map((face) => face.replaceAll("url(../media/", "url(/_next/static/media/"));
}

function declare(faces, family, weight) {
  return faces
    .map((face) => face.replace(/font-family:[^;]+/, `font-family:${family}`).replace(/font-weight:[^;]+/, `font-weight:${weight}`))
    .join("");
}

(async () => {
  let failed = false;
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const faces = await readFaces(page.request);
    const style = declare(faces, "New", "100 900") + DECLARED.map((weight) => declare(faces, "Old", weight)).join("");
    const rows = [...DECLARED, 600]
      .flatMap((weight) => ["Old", "New"].map((family) =>
        `<p id="${family}-${weight}" style="margin:0;font:${weight} 32px/48px ${family}">${SAMPLE}</p>`))
      .join("");
    await page.route(`${origin}/font-weight-check`, (route) =>
      route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><style>${style}</style>${rows}` }));
    await page.goto(`${origin}/font-weight-check`);
    const { loaded, broken } = await page.evaluate(async () => {
      await document.fonts.ready;
      const count = (status) => [...document.fonts].filter((face) => face.status === status).length;
      return { loaded: count("loaded"), broken: count("error") };
    });
    console.log(type.name(), "宣告", faces.length, "已載入", loaded, "載入失敗", broken);
    if (faces.length === 0 || loaded === 0 || broken > 0) failed = true;
    const checks = [
      ...DECLARED.map((weight) => [`Old-${weight}`, `New-${weight}`, true]),
      ["New-600", "New-700", false],
      ["Old-600", "Old-700", true],
    ];
    for (const [first, second, expectSame] of checks) {
      const firstShot = await page.locator(`#${first}`).screenshot();
      const secondShot = await page.locator(`#${second}`).screenshot();
      const same = firstShot.equals(secondShot);
      if (same !== expectSame) failed = true;
      console.log(type.name(), first, second, same ? "相同" : "不同", same === expectSame ? "符合預期" : "不符預期");
    }
    await page.screenshot({ path: `${out}/font-weight-${type.name()}.png` });
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
```

## 使用者可見文案

無。不改 `messages/*.json`，無新增翻譯用語。

## 既有測試檔變動清單

無。任何既有測試因本 change 轉紅，都要停下回報，不得改測試遷就。

## Risks / Trade-offs

- [Risk] `font-semibold` 的文字略細，使用者可能覺得標題變淡 → Mitigation: D2 已列範圍；preview 時以 `/matchmaker/players`、`/quiz`、`/live` 目視；若不接受，另開 change 決定字重，不在本 change 加補償。
- [Risk] 600 較窄使換行位置改變，影響 RWD 版面 → Mitigation: 量測顯示幾乎只會變窄；由既有 E2E 的版面測試（navbar、計分板零捲動、tour 窄螢幕、對戰台、統計表）在 gate 中確認。
- [Risk] 建置或 dev server 連不到 Google 字型服務（過去發生過下載逾時，也曾回傳 Turbopack 無法解析的網址而使首頁 500）→ Mitigation: 本 change 前後的下載量相同，風險不增不減；發生時重啟或重跑，不視為本 change 的失敗，並記錄。
- [Risk] Google 日後調整分片數，使「108」失效 → Mitigation: spec 與 C1 只要求「條數等於檔數」，不寫死 108。
- [Risk] 長效快取設錯路徑時，使用者端的舊內容無法收回 → Mitigation: 只有一條規則，`static-asset-headers.test.ts` 比對全部 `Cache-Control` 規則，C2 反向檢查 `icon.svg`、`/`、`/en`。
- [Risk] gzip 約 37 KB 是以既有產物去除重複宣告後的估算 → Mitigation: C1 記錄重新建置後的實測值，並以實測值為準。

## Migration Plan

- 部署：隨 `nextjs-pickball` 的下一次部署生效，不需 Dashboard 設定、不需後端配合。push 由使用者執行，push 後的確認見 tasks §6。
- 回滾：`git revert` 對應 commit 後重新部署。已被瀏覽器長效快取的檔案不影響回滾，新建置的檔名不同。

## Open Questions

（無；apply 階段的阻礙記在此處）
