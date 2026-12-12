import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkPreviewResponse, parseReadyUrl } from "./preflight-lib.mjs";

// 與 nextjs-pickball/messages 的 site.metaTitle 相同；刻意寫成字面量，
// 不在測試中讀翻譯檔，讓這個檔案只依賴被測的純邏輯。
const TITLE_ZH = "匹克球新手完全入門：規則與球拍選購一次搞懂";
const TITLE_EN = "Pickleball for Beginners: Rules and Paddle Buying Guide";

describe("parseReadyUrl", () => {
  it("從 preview 輸出取出 Ready on 網址並忽略色碼", () => {
    assert.equal(
      parseReadyUrl("[wrangler:info] Ready on http://localhost:8788\n"),
      "http://localhost:8788",
    );
    assert.equal(
      parseReadyUrl(
        "\u001b[32m[wrangler:info]\u001b[39m Ready on \u001b[1mhttp://localhost:8787\u001b[22m",
      ),
      "http://localhost:8787",
    );
    // 私有序列（如游標顯示 `ESC[?25h`）的參數含 `?`，也要一併去除。
    assert.equal(
      parseReadyUrl("\u001b[?25h\u001b[32m[wrangler:info]\u001b[39m Ready on http://localhost:8790\u001b[?25l"),
      "http://localhost:8790",
    );
    assert.equal(
      parseReadyUrl(
        "⎔ Starting local server...\n[wrangler:info] Ready on http://127.0.0.1:8796\n[wrangler:info] GET / 200 OK\n",
      ),
      "http://127.0.0.1:8796",
    );
  });

  it("輸出沒有 Ready on 時回傳 null", () => {
    assert.equal(parseReadyUrl("⎔ Starting local server..."), null);
    assert.equal(parseReadyUrl(""), null);
  });
});

describe("checkPreviewResponse", () => {
  it("200 且含該語系網站標題時通過", () => {
    assert.deepEqual(
      checkPreviewResponse({
        path: "/",
        status: 200,
        body: `<title>${TITLE_ZH}</title>`,
        expectedTitle: TITLE_ZH,
      }),
      { ok: true },
    );
    assert.deepEqual(
      checkPreviewResponse({
        path: "/en",
        status: 200,
        body: `<title>${TITLE_EN}</title>`,
        expectedTitle: TITLE_EN,
      }),
      { ok: true },
    );
  });

  it("網站標題以 HTML 跳脫後比對", () => {
    const expectedTitle = `Rock & "Roll" <Guide> it's`;
    assert.deepEqual(
      checkPreviewResponse({
        path: "/en",
        status: 200,
        body: "<title>Rock &amp; &quot;Roll&quot; &lt;Guide&gt; it&#x27;s</title>",
        expectedTitle,
      }),
      { ok: true },
    );
    assert.equal(
      checkPreviewResponse({
        path: "/en",
        status: 200,
        body: `<title>${expectedTitle}</title>`,
        expectedTitle,
      }).ok,
      false,
    );
  });

  it("200 但不含該語系網站標題時判定不是本專案", () => {
    const foreign = checkPreviewResponse({
      path: "/",
      status: 200,
      body: "<title>family-location mock</title>",
      expectedTitle: TITLE_ZH,
    });
    assert.equal(foreign.ok, false);
    assert.match(foreign.reason, /^\/ 的回應不含本專案標題/);

    const wrongLocale = checkPreviewResponse({
      path: "/",
      status: 200,
      body: `<title>${TITLE_EN}</title>`,
      expectedTitle: TITLE_ZH,
    });
    assert.equal(wrongLocale.ok, false);
    assert.match(wrongLocale.reason, /^\/ 的回應不含本專案標題/);
  });

  it("非 200 時失敗並附狀態碼", () => {
    for (const status of [307, 404, 500]) {
      const result = checkPreviewResponse({
        path: "/en",
        status,
        body: `<title>${TITLE_EN}</title>`,
        expectedTitle: TITLE_EN,
      });
      assert.equal(result.ok, false);
      assert.match(result.reason, /\/en/);
      assert.match(result.reason, new RegExp(String(status)));
    }
  });
});
