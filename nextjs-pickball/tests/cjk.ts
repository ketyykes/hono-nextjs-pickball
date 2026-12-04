// 中日韓字元 pattern：含漢字、假名、諺文，以及 CJK 標點（U+3000–U+303F）與全形符號（U+FF01–U+FF60），
// 才攔得下 `service：` 這類全形冒號。單元測試與 E2E 共用，用跳脫寫法避免檔內出現不可見字元。
export const CJK_PATTERN =
	/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF01-\uFF60]/u;
