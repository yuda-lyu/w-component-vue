# 規則帳本:點外側之判定

本檔為「以 `click` 判定點在外側／點遮罩」之組件(浮動 `WDrawer`、`WDialog`)與以按下、放開判定之彈窗(`buildPopper`)之規則、站點盤點與已知限制。索引見 `rulebook.md`。

## 十三、點外側之判定:以按下之處為準

> 狀態:**生效**(2026-12-19 cv357,Gitea #357;晚於 2.5.112)。

成因:按下與放開之目標不同時,瀏覽器之 `click` 目標為兩者之最近共同祖先。按於浮層內、放開於遮罩上時(拖曳選字、輸入區內選字、自行處理拖曳之子元件),`click` 落在遮罩層,僅以 `click` 之目標與座標判定即誤判為點外側。

- **R-OUT-1(記錄按下之處)** 監聽 `click` 以關閉之遮罩層(或其祖先),於**捕獲階段**以 `pointerdown` 記錄按下之處是否於浮層內:`WDrawer.ckDown`(`downInDrawer`,按於抽屜內為 true)、`WDialog.pointerdownOverlay`(`pointerdownOutside`,按於彈窗外為 true)。不用冒泡階段、不用 `mousedown`:內容之子元件 `stopPropagation`,或對 `pointerdown` 呼叫 `preventDefault`(瀏覽器因而不發出相容 `mousedown`)時,記錄不更新而沿用上一次。
- **R-OUT-2(WDrawer 之記錄只用一次)** `ckToggle` 於「非浮動」「拖曳寬度中」兩個早退之後讀取並清除;按下起於抽屜內者該次 `click` 不關閉。每次 `pointerdown` 重設,開啟(`opening`)時亦清除。起於遮罩者照舊(點遮罩關閉;自遮罩拖入抽屜放開,以放開之座標判為抽屜內而不關閉)。方向(`from-left`／`from-right`)不影響判定。
- **R-OUT-3(彈窗之記錄依指標分別保存)** `buildPopper` 之「按下於觸發區或內容區內」以 `pointerId` 分別記錄(`presses`),放開時只取同一指標之記錄,只用一次;另一指標自內容區內按下而仍按著(拖曳中)時,任何指標之點擊皆不視為點外側;觸控之 `mousedown` 於放開後才補發、拖曳者不補發,故觸控之按下處另於 `pointerdown` 當下記錄(`touchesInner`),手指先拖、滑鼠或筆後點者亦同。同一次按下只要求關閉一次:`modeHide` 為 `mousedown` 者於按下時已送出(`hideSent`),父層延後回填者放開時不重送。滑鼠事件不帶 `pointerId`,以共用監聽(`pointerdown`、`pointerup`、`pointercancel`、`pointermove`)所記之最近指標得知。取消、於視窗外放開者之記錄不再有用,於下一次按下時清除。`modeHide` 為 `click`、`mousedown` 皆同(2026-12-26、2026-12-27;晚於 2.5.121)。
- **R-OUT-4(顯示中被移除者當場清理)** `buildPopper` 之 `destroy` 於顯示中(`popperShow`)時,直接以 `hidePopper` 銷毀定位物件並移出顯示清單(`WTooltip.vue` 之 `kpRespList`),不等父層改 `value`:元件已移除,之後之改變不會送達。定位物件不銷毀者每次留下 `window` 之 `resize` 1 個與 `scroll` 2 個監聽;未移出顯示清單者,其外層之彈窗一直不是最上層,點外側與 `Esc` 皆無作用(2026-12-28;晚於 2.5.124)。
- **R-OUT-5(任何收起方式皆回報)** 內容插槽之 `funHide`(`WTooltip.hideBySlot`)先於內部收起,再與點外側、`Esc` 相同回報 `input(false)` 一次;已收起者不重複回報。只於內部收起者,以 `v-model` 綁定之值停在 `true`,下一次點擊觸發區不會開啟(2026-12-28;晚於 2.5.124)。

### 13.1 站點盤點(2026-12-19,`src/components`、`src/js`)

| 站點 | 判定方式 | 結論 |
|---|---|---|
| `WDrawer.vue` `ckToggle`(偵測層 `@click`) | `click` 之目標與座標 | 有缺陷,已修(R-OUT-1、R-OUT-2) |
| `WDialog.vue` `clickOutside`(遮罩 `@click`;`WConfirm` 經此) | 按下之記錄＋`click` 之目標與座標 | 原以冒泡階段之 `mousedown` 記錄,同型缺陷僅於內容子元件攔截按下事件時出現,已修(R-OUT-1) |
| `src/js/buildPopper.mjs`(`WPopup` 及以其為底之組件) | `window` 之 `mousedown` 記錄＋`mouseup` 判定,不用 `click` | 機制不同。內容內按下、外側放開者不隱藏;多指標之記錄互相覆寫已修(R-OUT-3)。**內容之子元件攔截 `mousedown` 傳遞時,自其上按下、拖至外側放開會隱藏彈窗**(實測;點擊該子元件本身不隱藏):是否改於捕獲階段記錄,待裁示 |
| `WImageViewer`、`WImageCascading`(viewerjs) | 第三方函式庫 | 非本套件手寫之判定,未盤點 |
| `WSlider`、`WButtonChip`、`popupKeyboardFocus` 之 `contains` | 拖曳目標、插槽內控制項、焦點移動 | 不適用(非「點外側即關閉」) |

### 13.2 已知限制

- `WDrawer`:於抽屜內按下、於 `WDrawer` 之外放開(或觸控拖曳致 `pointercancel`)時,偵測層收不到 `click`,記錄留到下一次 `pointerdown` 或下一次開啟。其間只有**不經 `pointerdown` 之 `click`**(程式對偵測層派發)會被略過一次;真實之滑鼠、觸控、筆皆先有 `pointerdown`,不受影響(`e2e-drawerPressInside`〈已知限制〉案)。
- `WDialog`:程式模擬「點外側」須先派發 `pointerdown`,只派發 `mousedown`、`click` 者不再記錄按下之處。
- 多指觸控:非首要指標之 `pointerdown` 亦改寫記錄;瀏覽器對多指手勢一般不發出 `click`,未另判 `isPrimary`,未實測。
- 彈窗(R-OUT-3):①同一滑鼠於按住一鍵時再按另一鍵者,後按者之記錄取代先按者(原有行為);②內容之子元件攔截 `mousedown` 者沒有記錄(13.1),其拖曳途中另有手指點外側時照舊收合;③手指放開至瀏覽器補發該次 `mousedown`、`mouseup` 之間(同一工作內,通常不到 1 ms)恰有另一指標按下者,該次補發會歸給後者。

### 13.3 測試

| 規則 | 測試檔 | 案 |
|---|---|---|
| R-OUT-1、R-OUT-2(WDrawer) | `test/e2e-drawerPressInside.test.mjs`(測試頁沿用 `test/tools/e2e-entry-drawerOverlap.mjs`) | 按下起於抽屜內(文字、拖曳寬度開啟、輸入區、攔截事件傳遞之子元素、超出抽屜範圍之子元素、座標落於抽屜內、其後點遮罩、其後程式 click)、`from-right`、放開於 `WDrawer` 之外、觸控、按下起於遮罩與拖曳寬度之守門 |
| R-OUT-1(WDialog) | `test/e2e-dialogPressInside.test.mjs`(測試頁 `test/tools/e2e-entry-dialogPressInside.mjs`) | 兩種攔截之子元素 × 強制／非強制模式;拖曳選字與自遮罩拖入之守門 |
| R-OUT-3 | `test/e2e-multiPointer.test.mjs`(測試頁 `test/tools/e2e-entry-multiPointer.mjs`)、`unit-buildPopperTrigger`(監聽之共用與移除)、`e2e-colorSelect`〈拖曳途中另有手指觸碰〉 | 滑鼠加觸控、筆加觸控 × `modeHide` 之 `click`、`mousedown`;由內拖出、由外拖入、取消、視窗外放開、無指標事件之合成滑鼠事件;純觸控之點內、點外與點觸發區;手指先拖而滑鼠或筆後點外側、手指取消後點外側、父層延後回填時只關閉一次 |
| R-OUT-4、R-OUT-5 | `test/e2e-popupRemoveOpen.test.mjs`(測試頁 `test/tools/e2e-entry-popupRemoveOpen.mjs`) | 顯示中被移除 × `v-model`、`isolated`、`value` 固定為 `true`、`WTooltip`,各連續 3 次而監聽數回到原值;要求開啟後隨即被移除;內層被移除後外層以點外側、`Esc` 關閉;`funHide` × 三種綁定 |

## 十四、關閉過場中之事件穿透

> 狀態:**生效**(2026-12-19 cv362,Gitea #362;2026-12-20 cv362b 擴及非浮動;晚於 2.5.113)。

成因:抽屜隱藏時,半透明層與偵測層延至過場結束(約 300 ms)才移除,其間照常接收指標事件:浮動時下方內容區收不到;非浮動時(半透明層全透明,兩層為抽屜寬)展開至原抽屜位置之內容區收不到。浮動時淡出中再點一次偵測層又重新計時並重發 `input(false)`。

- **R-FADE-1(過場中不攔截)** `state` 為 `hiding` 時(浮動與非浮動皆然),半透明層與偵測層 `pointer-events:none`,抽屜本體(`divDrawer`,位於偵測層內,會繼承)`pointer-events:auto`;其餘狀態三者皆不設該屬性(沿用繼承值,外層容器為 `none` 者照舊穿透)。`opening`、`opened` 照舊攔截;不改計時與過場。單一擁有者:`useLayerPointerStyle`、`useDrawerPointerStyle`。
- **R-FADE-2(已要求關閉者不再重發)** `toggleValue` 於第一個 await 之前記下要求值(`___valueToggleNow___`);`ckToggle` 見其為 false 即返回,涵蓋 `state` 尚未轉為 `hiding` 之空窗、`hiding` 中與已 `hidden`。不以 `state === 'hiding'` 判定(`state` 較晚寫入)。
- **R-FADE-3(記錄不帶入下一次開啟)** 見 R-OUT-2:開啟時清除 `downInDrawer`。

### 14.1 同型站點盤點(2026-12-19)

| 浮層 | 關閉方式 | 結論 |
|---|---|---|
| `WDrawer`(浮動) | 淡出 300 ms 後移除兩層 | 有缺陷,已修 |
| `WDrawer`(非浮動) | 半透明層(全透明)與偵測層(皆抽屜寬)於抽屜滑出之 300 ms 內仍蓋住正在展開之內容區 | 同機制,已修(cv362b,主控裁定) |
| `WDialog`(`WConfirm` 經此) | 關閉無過場,遮罩隨 `v-if` 立即移除 | 無此情形 |
| `buildPopper`(`WPopup`、`WTooltip` 及以其為底者) | 關閉無過場,直接 `hidden` | 無此情形 |
| `WImageViewer`、`WImageCascading`(viewerjs,經 wsemi `domShowImages`) | wsemi 已以 `hide(true)` 立即關閉 | 無此情形 |

### 14.2 已知限制

- `ckToggle` 之 R-FADE-2 只擋偵測層之 `click`;`value` 由父層單向綁定且忽略 `input` 者,抽屜關閉後之行為同前(不再可點)。
- 淡出期間落在下方內容之點擊,由內容自行處理(含再次開啟抽屜)。

### 14.3 測試

| 規則 | 測試檔 | 案 |
|---|---|---|
| R-FADE-1～R-FADE-3 | `test/e2e-drawerFadePassThrough.test.mjs`(測試頁沿用 `test/tools/e2e-entry-drawerOverlap.mjs`) | 滑鼠點擊、拖曳、觸控、父層關閉、`from-right`、程式派發 `click`(hiding、同一工作內兩次、hidden 後)、重開、記錄清除兩案、過場尚未結束即銷毀時解除過場監聽、守門(opened、opening、抽屜本體、外層 `pointer-events:none`);非浮動:兩方向點擊、拖曳、觸控、抽屜本體、已開啟照舊 |

### 14.4 變更紀錄

- 2026-12-19 cv362:新增第十四節(R-FADE-1～3);R-OUT-2 增「開啟時清除」。
- 2026-12-20 cv362b:R-FADE-1 去掉浮動條件,非浮動之關閉過場中亦不攔截(主控裁定:所有入口一致)。
