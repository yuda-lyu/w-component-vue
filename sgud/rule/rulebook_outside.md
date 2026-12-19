# 規則帳本:點外側之判定

本檔為「以 `click` 判定點在外側／點遮罩」之組件(浮動 `WDrawer`、`WDialog`)之規則、站點盤點與已知限制。索引見 `rulebook.md`。

## 十三、點外側之判定:以按下之處為準

> 狀態:**生效**(2026-12-19 cv357,Gitea #357;晚於 2.5.112)。

成因:按下與放開之目標不同時,瀏覽器之 `click` 目標為兩者之最近共同祖先。按於浮層內、放開於遮罩上時(拖曳選字、輸入區內選字、自行處理拖曳之子元件),`click` 落在遮罩層,僅以 `click` 之目標與座標判定即誤判為點外側。

- **R-OUT-1(記錄按下之處)** 監聽 `click` 以關閉之遮罩層(或其祖先),於**捕獲階段**以 `pointerdown` 記錄按下之處是否於浮層內:`WDrawer.ckDown`(`downInDrawer`,按於抽屜內為 true)、`WDialog.pointerdownOverlay`(`pointerdownOutside`,按於彈窗外為 true)。不用冒泡階段、不用 `mousedown`:內容之子元件 `stopPropagation`,或對 `pointerdown` 呼叫 `preventDefault`(瀏覽器因而不發出相容 `mousedown`)時,記錄不更新而沿用上一次。
- **R-OUT-2(WDrawer 之記錄只用一次)** `ckToggle` 於「非浮動」「拖曳寬度中」兩個早退之後讀取並清除;按下起於抽屜內者該次 `click` 不關閉。每次 `pointerdown` 重設。起於遮罩者照舊(點遮罩關閉;自遮罩拖入抽屜放開,以放開之座標判為抽屜內而不關閉)。方向(`from-left`／`from-right`)不影響判定。

### 13.1 站點盤點(2026-12-19,`src/components`、`src/js`)

| 站點 | 判定方式 | 結論 |
|---|---|---|
| `WDrawer.vue` `ckToggle`(偵測層 `@click`) | `click` 之目標與座標 | 有缺陷,已修(R-OUT-1、R-OUT-2) |
| `WDialog.vue` `clickOutside`(遮罩 `@click`;`WConfirm` 經此) | 按下之記錄＋`click` 之目標與座標 | 原以冒泡階段之 `mousedown` 記錄,同型缺陷僅於內容子元件攔截按下事件時出現,已修(R-OUT-1) |
| `src/js/buildPopper.mjs`(`WPopup` 及以其為底之組件) | `window` 之 `mousedown` 記錄＋`mouseup` 判定,不用 `click` | 機制不同,未改。內容內按下、外側放開之一般情形不隱藏;**內容之子元件攔截 `mousedown` 傳遞時,自其上按下、拖至外側放開會隱藏彈窗**(實測;點擊該子元件本身不隱藏)。是否改於捕獲階段記錄,待裁示 |
| `WImageViewer`、`WImageCascading`(viewerjs) | 第三方函式庫 | 非本套件手寫之判定,未盤點 |
| `WSlider`、`WButtonChip`、`popupKeyboardFocus` 之 `contains` | 拖曳目標、插槽內控制項、焦點移動 | 不適用(非「點外側即關閉」) |

### 13.2 已知限制

- `WDrawer`:於抽屜內按下、於 `WDrawer` 之外放開(或觸控拖曳致 `pointercancel`)時,偵測層收不到 `click`,記錄留到下一次 `pointerdown`。其間只有**不經 `pointerdown` 之 `click`**(程式對偵測層派發)會被略過一次;真實之滑鼠、觸控、筆皆先有 `pointerdown`,不受影響(`e2e-drawerPressInside`〈已知限制〉案)。
- `WDialog`:程式模擬「點外側」須先派發 `pointerdown`,只派發 `mousedown`、`click` 者不再記錄按下之處。
- 多指觸控:非首要指標之 `pointerdown` 亦改寫記錄;瀏覽器對多指手勢一般不發出 `click`,未另判 `isPrimary`,未實測。

### 13.3 測試

| 規則 | 測試檔 | 案 |
|---|---|---|
| R-OUT-1、R-OUT-2(WDrawer) | `test/e2e-drawerPressInside.test.mjs`(測試頁沿用 `test/tools/e2e-entry-drawerOverlap.mjs`) | 按下起於抽屜內(文字、拖曳寬度開啟、輸入區、攔截事件傳遞之子元素、超出抽屜範圍之子元素、座標落於抽屜內、其後點遮罩、其後程式 click)、`from-right`、放開於 `WDrawer` 之外、觸控、按下起於遮罩與拖曳寬度之守門 |
| R-OUT-1(WDialog) | `test/e2e-dialogPressInside.test.mjs`(測試頁 `test/tools/e2e-entry-dialogPressInside.mjs`) | 兩種攔截之子元素 × 強制／非強制模式;拖曳選字與自遮罩拖入之守門 |
