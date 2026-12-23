# 規則帳本:組件行為與 e2e 測試檔之對應

索引見 `sgud/rule/rulebook.md`。

## 十七、訊息提示、徽章、縮放容器與時間組件之行為 ↔ 測試

e2e 皆以真瀏覽器載入原始碼(進入點 `test/tools/e2e-entry-*.mjs`),以畫面文字、版面尺寸、事件與綁定值斷言,不用標準圖。改下列原始碼須跑同列之測試檔。

| 組件(原始碼) | 測試檔 | 涵蓋之行為 |
|---|---|---|
| `WAlert.mjs`(即 wsemi `domAlert`) | `e2e-alert`(A01～A12) | 預設位置與外觀、HTML 訊息、五種 `type` 與無效值、九種位置與無效值、關閉鈕(停留淡入、點擊關閉、點外側不關)、多則堆疊、`time` 之各型別值、自訂樣式與缺項預設、無效訊息與選項、回傳之 Promise |
| `WBadge.vue` | `e2e-badge`(B01～B07) | 預設外觀、文字與數字、`badgeAlign` 左中右與無效值、外框涵蓋徽章、掛載與文字改變時之 `resize`、執行期切換對齊、樣式屬性(含值帶分號、圓角與框寬 0) |
| `WPanelScale.vue` | `e2e-panelScale`(P01～P10) | 預設不縮放、縮放後之佔位與後方元素位置、非數字與 0、內容尺寸改變(含組件內 DOM 無變動者)、執行期改 `scale`、文字不因縮放重新換行、縮放後內部按鈕可點、縮小後原尺寸超出部分不攔點擊 |
| `WTimedayRange(Core).vue`、`WTimeminute(Core).vue`、`WTimeminuteRange(Core).vue` | `e2e-timeRange`(以同一案例表驅動三組件;T01～T25) | 預設顯示、值之顯示與外部改值不回送事件、選日與選時分之事件與值串接、跨月跨年與閏年二月之日曆格、無效日期與時分格式、起訖相反與同一時點、點外側收合、`editable`、左側圖示事件、各文字與外觀屬性、時分清單之參數、鍵盤操作、Core 單獨使用之預設(T25) |

### 時分欄與無項目之選單(2026-12-22)

| 規則 | 內容 | 測試 |
|---|---|---|
| R-TM-VALID | 時分之有效與否只有一個判準(`WTimeminuteCore` 之 `isHourMinute`,即 `istime`,00:00～23:59):顯示、清單、`minutesCustom`、送出事件皆依它.無效之外部值顯示 `00:00`;清單不列出不成立之時分(`hourMax` 超過 23 時列至 23 時) | `e2e-timeRange` T06、T06b、T14 |
| R-TM-LIST | `hourMin`、`hourMax` 須為非負整數且前者不大於後者,`minuteInter` 須為正整數,否則無可選時分 | 同上 T14、T15 |
| R-SEL-EMPTY | `WTextSuggestCore` 之 select 模式(`WTextSelect`、時分欄)無項目時,點擊與按 Enter 不視為展開:不送 `update:focused` 與 `update:showPanel`,其後項目到齊亦不自行開啟;suggest 模式不適用(其 `focused` 由文字框失焦改回,打字後項目才到齊者須能開啟) | `e2e-timeRange` T15、`e2e-popupKeyboardFocus`「無項目時…」、「WTextSuggest: 於觸發層之輸入框打字開啟清單…」 |

刻意維持現行(主控 2026-12-22 裁定,已寫入 JSDoc):徽章 `text` 為空字串仍顯示(可作紅點);區間起晚於訖照原樣顯示、由使用端檢查;`WPanelScale` 之 `scale` 須為正數;徽章 `center`、`right` 適用短文字.

## 十八、多切分面板 `WPanelDivideMulti`(任意列欄、工具列、格子保留;2026-12-23,Gitea #396)

佈局與分隔條位置之計算單一擁有者 `src/js/panelDivideLayout.mjs`(不碰 DOM);元件不再組合 `WPanelDivideHorizontal`/`Vertical`/`Triple`。測試檔:`unit-panelDivideLayout`(純函數;含固定種子之隨機性質案)、`e2e-panelDivideMulti`(含〈既有用法〉)、`e2e-panelDivideMultiUi`(工具列與樣式)、`e2e-panelDivideMultiState`(拖曳後之邊界、記憶、`resize`、重算次數、父層捲軸、`resetRatios` 與 `setLayout`)、`e2e-panelDivideMultiOverlay`(格內全螢幕層、堆疊環境、聚焦);對拍前後差異依 README〈Breaking changes〉逐條。

| 規則 | 內容 |
|---|---|
| R-PD-COUNT | `rows`、`cols` 經 `toCount`:數字字串視同數字、小數捨去、小於 1 與非有限數(含 `Infinity`)者為 1,不設上限(極大值產生等量 DOM,由使用端自負);`NaN` 或非數字字串者整個佈局回退 1:1 並 `console.error`;兩者同一更新內同時改變時只判定最後之佈局 |
| R-PD-LAYOUTS | `layouts` 非空時佈局不在其內即回退 1:1(全無效時一律回退,下拉無選項);元素為 `'r:c'` 字串或 `{ rows, cols, text }`,重複之 `r:c` 只列一次(次序依首次出現);給定文字者用其文字,給定文字彼此不同者以 `'r:c'` 顯示並 `console.warn`(不依順序擇一) |
| R-PD-SETLAYOUT | `setLayout` 與下拉選取:結果同目前佈局時不發任何事件;`update:rows`、`update:cols` 只發改變者,`change-layout` 一次;清單外之佈局、漏給或非有效正整數之參數(以 wsemi `iseint(v, { min: 1 })` 判定,數字字串可;`null`、空字串、布林、陣列、0、負數、小數、`Infinity` 皆拒):佈局不變、不發事件,`console.error` 一次(不改送 1:1;只有 `rows`/`cols` 屬性無效時才回退 1:1,屬性之 `null`、0、小數另依 R-PD-COUNT)。事件處理函式內再改佈局者,前一次停止其餘事件,其尚未告知父層之 `update:rows`/`update:cols` 由後一次帶出:最後佈局、父層之值與末則 `change-layout` 皆為最後一次所要求 |
| R-PD-KEEP | 各格以格序為 key,切換佈局、開關 `draggable`/`scrollable`/工具列時,格序仍存在者不重建;格序消失後再出現者新建 |
| R-PD-BOUNDS | 分隔條位置依最小、最大寬高(`limitBounds`),須滿足:①對自己之輸出再套一次不變;②放得下時(最小之和 ≤ 總尺寸 ≤ 最大之和且最小 ≤ 最大)各區介於最小與最大;③拖曳第 i 條後其他條之畫面位置不變。無法滿足者(總尺寸小於最小 × 區數,或大於最大 × 區數)與給定比例無關:由末區起各給足最小(或最大),首區收其餘,不足者為 0,全部分隔條固定(`dragBound` 回原處、`moveBound` 保留給定值);最小大於最大時以最小為準(`getLimits`)。④面板尺寸逐 1px 改變時任一分隔條之位移不大於 1px,放得下與放不下之交界亦同(why:兩種算法各自成立而交界不相接時,拉寬 1px 分隔條會跳數百 px;新增或改寫任一分支都須驗交界)。放得下時先逐條套用 `limitBound`(前區最小、最大,再後區最小、最大,每區兩項皆以套用前之尺寸判定,同 `WPanelDivideHorizontal`),再以 `pushBounds` 夾入可行範圍。改此處須先跑 `unit-panelDivideLayout` 之隨機性質案與連續性案 |
| R-PD-DRAG | 拖曳只移動被拖曳者(`each-col` 只本欄;`all-cols` 各欄同序,各欄各自依指標位置夾於自己之可動範圍,互不影響、與欄之順序無關,各欄之線可不對齊);非拖曳者之給定值只在沿用它不改變畫面時保留,否則記畫面值;限制無法滿足時全部停在原處(R-PD-BOUNDS)。`update:ratiosX`/`update:ratiosY`/`drag-end` 送出畫面上之位置,每欄恆遞增 |
| R-PD-MEMORY | 記住拖曳位置:欄寬以欄數為鍵(只改列數時欄寬不變)、列高以「列:欄」為鍵;`ratiosX`/`ratiosY` 內容改變(含原地 `splice`)即清除該軸;內容相同之新陣列(模板字面值)不清除 |
| R-PD-RESET | `resetRatios` 只處理有分隔條(列數或欄數大於 1)且尚未均分之軸:內容未變、單列之 `ratiosY`、單欄之 `ratiosX` 皆不發事件,亦不蓋掉父層為其他佈局保存之比例 |
| R-PD-SIZE | 未顯示工具列且不可捲動時,1:1 之 slot 寬高與 `resize` 事件取根元素(與舊版同);否則取面板區。執行中開關工具列、`scrollable` 或切換佈局使該尺寸改變者,一律發一次新尺寸,未變者不發(量測對象改變時由 `checkResize` 補發,偵測器隨後會自行回報者不補);隱藏中不發,恢復顯示時發,於同一幀內隱藏再顯示者偵測器不回報,由 `checkResize` 於下一幀補查。`sold` 一律為上次**發出**之尺寸(首次照偵測器,為 0),`smode` 依其重算;與上次發出者同尺寸者不發,惟視窗事件與重新顯示(偵測器之 `sold` 為 0)照發。量測層 `v-domresize` 固定 `{ sync: true }`,不隨 `scrollable` 重建;`scrollable` 以面板區之 CSS `min-width`/`min-height` 撐出捲軸;根元素不帶 `:style`(否則蓋掉父層 `v-show`) |
| R-PD-SELECT | `selectProps` 中值為 `undefined` 之鍵用本組件預設,`null` 照傳;不得蓋掉本組件控制之 `items`、`value`、`keyText` 與選取事件 |
| R-PD-STACK | 各格與其外各層(面板區、可捲動區、外層包裝、根元素)不得自成堆疊環境,亦不得成為 `position:fixed` 之定位基準:不得有 `z-index`、`isolation`、`transform`、`perspective`、`contain`、`filter`、`backdrop-filter`、`will-change`、`opacity`(小於 1)、`container-type`。why:格內之 `WDialog`、`WConfirm`、`afloatByFix` 之 `WDrawer` 與 `z-index` 為 2 以上之 `position:fixed` 全螢幕層須蓋住鄰格與分隔條;代價為格內 `z-index` 2 以上之元素會蓋住分隔條(刻意,README 已寫)。各格為絕對定位而無 `z-index`,故沒帶 `z-index` 之全螢幕層蓋不住後面之格;分隔條整組為 `z-index:1` 且在各格之後,故層之 `z-index` 為 1 時分隔條在其上。盤點見 18.1;測試 `e2e-panelDivideMultiOverlay` |
| R-PD-CLIP | 多格時各格只裁切、不可被捲動:`overflow:clip` 加 `display:flow-root`,瀏覽器不支援時退回 `overflow:hidden`(同 R-SCR-OUTER-CLIP,偵測函式共用 `src/js/supportsOverflowClip.mjs`);`scrollable` 之內容層同 |
| R-PD-HOVER | 滑鼠移入移出分隔條時各格 slot 之重算次數為 0(含有給 `barColorHover`):移入狀態只存於內嵌子組件 `DivideBars`,不得放回本組件之 `data`(scoped slot 於本組件 render 內執行,本組件重繪即重算全部格);拖曳中之顏色與 `all-cols` 整組變色由 `barDrag` 決定 |
| R-PD-EDGE | 分隔條貼齊面板邊緣時整條留在面板內(位置夾於 0～面板尺寸減條寬),不使 `overflow:auto` 之父層出現捲軸 |
| R-PD-OVERLAP | 同軸同欄之分隔條重疊時,已無可動空間(以畫面位置計不足 1px)而與可動者重疊者置於下層,使疊在同一邊緣者逐條皆可抓回;不重疊者次序不變。`DivideBars` 根元素自成堆疊環境(`z-index:1`),各條之次序只在其內比較,以 `z-index` 0／1 表示,不以搬移 DOM 節點表示(拖曳中搬移指標下之節點會使移入移出事件遺失);各條不得超出此範圍,否則破壞 R-PD-STACK。測試 `e2e-panelDivideMultiState`「疊在同一處之分隔條」 |
| R-PD-UNMOUNT | 銷毀時清除拖曳器,不殘留 window 之指標事件監聽 |

### 18.1 盤點:會改變堆疊或定位基準之樣式(R-PD-STACK)

於專案根執行:

```bash
git grep -n -E "isolation|z-index|transform|perspective|contain:|container-type|filter:|will-change|opacity" -- src/components/WPanelDivideMulti.vue
```

應命中 5 行(2026-12-23 pd1491c 實跑):`usePanes` 內之說明註解 1 行;`DivideBars` 之說明註解與根元素 `z-index:1` 各 1 行(分隔條整組須高於各格之一般內容,不在格之祖先鏈上);`useBars` 之橫條與直條各 1 行(`z-index` 0 或 1,只在 `DivideBars` 內比較,見 R-PD-OVERLAP)。多出者逐行判定是否落於格或其外各層;計算後樣式另由 `e2e-panelDivideMultiOverlay`「各格與其外之各層皆不自成堆疊環境…」驗(含拖曳中與 `scrollable`)。

## 十九、級距圖例 `WLevelGrade` 之箭頭(2026-12-23)

| 規則 | 內容 | 測試 |
|---|---|---|
| R-LG-VALUE | `value` 不是有效數字(wsemi `isenum`:`null`、未給、空字串、布林、`NaN`、無限值、非數字字串)時不顯示箭頭,不得當成 0;數字字串照常 | `e2e-levelGrade` |
| R-LG-LIMIT | 級距之上下限有給而不是數字(wsemi `isnum`)者,該級距不參與判定,不得當成 0;未給者視為 0(既有用法);`Infinity` 可作不設限;重疊處取前者 | 同上 |

同類寫法(以 `cdbl` 或寬鬆比較之結果決定「目前值在哪一級或哪個位置」)之其他站點:`WProgressBar`、`WProgressCircle`、`WSlider`、`WColorPickAlpha`、`WPickSurface`、`WPanelDivideHorizontal`/`Vertical`/兩個 `Triple`、`WSegmentsVertical`,其無效值應如何呈現須另定(見 `sgud/state/state.md` 已知缺口第 11 項)。
