import { describe, it, expect } from "vitest";
import { CORE_ERROR_CODES } from "../../src/api/errors";
import {
  TRANSFER_ERROR_CODE,
  TRANSFER_MESSAGES,
  missingRosterCsvHeadersParams,
} from "../../src/matchmaker/transfer-types";

describe("匯入匯出錯誤碼", () => {
  it("每則匯入匯出訊息都對應一個 transfer 錯誤碼", () => {
    expect(Object.keys(TRANSFER_ERROR_CODE).sort()).toEqual(Object.keys(TRANSFER_MESSAGES).sort());

    const catalog: readonly string[] = CORE_ERROR_CODES;
    for (const [key, code] of Object.entries(TRANSFER_ERROR_CODE)) {
      expect(catalog, `${key} 的錯誤碼 ${code} 不在目錄內`).toContain(code);
      expect(code.startsWith("transfer."), `${key} 的錯誤碼 ${code} 領域不是 transfer`).toBe(true);
    }

    // 鍵與錯誤碼的對應以字面量鎖住：避免值被換成目錄內另一個 transfer 碼而仍通過上述檢查。
    expect(TRANSFER_ERROR_CODE).toEqual({
      invalidJson: "transfer.invalidJson",
      unsupportedVersion: "transfer.unsupportedVersion",
      invalidStructure: "transfer.invalidStructure",
      localStorageUnavailable: "transfer.localStorageUnavailable",
      quotaExceeded: "transfer.quotaExceeded",
      missingRosterCsvHeaders: "transfer.missingRosterCsvHeaders",
    });

    // 中文訊息逐字不變：以字面量鎖住，錯誤碼只是附加資訊。
    expect(TRANSFER_MESSAGES.invalidJson).toBe(
      "備份檔案的內容不是合法的 JSON 格式。檔案可能已損毀或遭手動修改，資料未被匯入。請確認檔案未損毀，或重新匯出一份備份後再試一次。",
    );
    expect(TRANSFER_MESSAGES.unsupportedVersion).toBe(
      "備份檔案的版本不受目前系統支援。系統僅能讀取 version 1 的備份格式，資料未被匯入。請改用符合目前版本的備份檔案，或以現在的系統重新匯出一份最新格式的備份。",
    );
    expect(TRANSFER_MESSAGES.invalidStructure).toBe(
      "備份檔案的內容不符合預期的結構。檔案可能缺少備份必要的欄位、其中的參賽者／目前回合／歷史紀錄之一不合法，也可能這根本不是本系統匯出的備份檔，資料未被匯入。請確認匯入的是本系統匯出的備份檔，並確認參賽者等欄位是否完整（例如強度分數需介於 1.00 至 8.00 之間），必要時重新匯出一份備份後再試一次。",
    );
    expect(TRANSFER_MESSAGES.localStorageUnavailable).toBe(
      "此瀏覽器目前無法使用 LocalStorage 儲存空間。可能處於私密瀏覽模式或瀏覽器限制寫入，資料未被匯入。請改用一般瀏覽模式，或更換瀏覽器後再試一次。",
    );
    expect(TRANSFER_MESSAGES.quotaExceeded).toBe(
      "寫入本機儲存空間時已超出瀏覽器的容量上限。這份資料因此未被儲存，但備份檔案本身沒有遺失。請先清除舊資料或減少匯入筆數後再試一次。",
    );
    expect(TRANSFER_MESSAGES.missingRosterCsvHeaders(["名稱", "性別"])).toBe(
      "CSV 標題列缺少必填欄位：名稱、性別。缺少的欄位無法對應到任何一行資料，因此整份 CSV 未被匯入。請於標題列補齊缺少的欄位名稱後重新匯入。",
    );
  });

  it("缺少 CSV 標題欄的參數為以頓號連接的欄位名稱", () => {
    expect(missingRosterCsvHeadersParams(["名稱", "性別"])).toEqual({ headers: "名稱、性別" });
    expect(missingRosterCsvHeadersParams(["名稱"])).toEqual({ headers: "名稱" });
  });
});
