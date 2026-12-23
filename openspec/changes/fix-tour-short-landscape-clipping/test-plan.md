# Test Plan: fix-tour-short-landscape-clipping

> 路徑皆在 `nextjs-pickball/` 下。不新增測試，擴充既有 E2E 的視窗清單（真紅燈）。

## tour-experience

### Requirement: 互動體驗在手機橫放時不裁切

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊 | 英文互動體驗橫放 | 加 640×290；既有檢查項目 | 英文溢出最多 | E2E |
| 手機橫放時互動體驗不裁切且不與跳過按鈕重疊 | 中文互動體驗橫放 | 同上 | 中文只差 1px，等於既有容許誤差，可能不會紅 | E2E |

`矮視窗樣式的生效範圍` 由既有單元測試涵蓋，不變。

## Coverage gaps

- 真機的瀏覽器工具列高度：請使用者確認
