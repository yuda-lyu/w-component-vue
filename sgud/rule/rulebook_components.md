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
| R-PD-COUNT | `rows`、`cols` 經 `toCount`:數字字串視同數字、小數捨去、小於 1、非有限數(含 `Infinity`)與非十進位寫法之字串(`'0x10'`)者為 1,不設上限(極大值產生等量 DOM,由使用端自負);`NaN` 或非數字字串者整個佈局回退 1:1 並 `console.error`;兩者同一更新內同時改變時只判定最後之佈局 |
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

同類寫法(以 `cdbl` 或寬鬆比較之結果決定「目前值在哪一級或哪個位置」)之其他站點:`WProgressBar`、`WProgressCircle`、`WSlider`、`WColorPickAlpha`、`WPickSurface`、`WPanelDivideHorizontal`/`Vertical`/兩個 `Triple`、`WSegmentsVertical`,其無效值之處置已於 2026-12-24 完成,見二十之 R-NUM-*。

## 二十、選色器 `WColorSelect` 之兩種版面、配色與換算、無效數值、`WListHorizontal` 底線(2026-12-24;晚於 2.5.120)

### 20.1 選色器配色與取值

除註明版面者外,兩種版面(`panelMode`:`boxed` 分區、`flat` 直式)皆適用。

| 規則 | 內容 | 測試 |
|---|---|---|
| R-CS-OWNER | 各顏色屬性之宣告預設一律 `null`,實際預設只寫在 `src/js/colorSelectColors.mjs` 之 `light`、`dark`(兩表鍵相同),由 `resolveColors` 決定(`flat` 之淺色另以 `flatLight` 覆蓋 `light`;深色兩版面同表);元件內不另寫色碼 | `unit-colorSelectColors`、`unit-colorSelect`、`unit-colorSelectFlat`(執行中與不給時之全部顏色) |
| R-CS-GIVEN | 是否給予以**值**判斷(非空字串),不看是否傳入(`$options.propsData`):執行中由有效改為 `null`、`''`、數字、物件即回到該 `theme` 之預設,改回即恢復 | `unit-colorSelect`、`unit-colorSelectFlat` |
| R-CS-LIGHT | 未給新屬性者,淺色之 DOM 與改版前逐字相同(改前版產製之夾具 `fixture-colorSelectPlain.json`,不得由現行版重產)。夾具為改前版另套 `inputTextWidth` 預設 48 與觸發區色塊 `flex-shrink:0` 後產製,其餘逐字相同 | `unit-colorSelect` |
| R-CS-THEME | 只認 `theme="dark"`,其他值皆為淺色。深色或 `flat` 時底色由 WPopup 上色、內容容器透明(只畫一層,半透明底色才不會疊深);深色另加 `color-scheme:dark`;輪廓色仍為套件焦點色,深色頁面以 `outlineColorFocus` 另給 | `unit-colorSelect`、`unit-colorSelectFlat`(半透明底色只上一層)、`e2e-colorSelect`、`e2e-colorExamples` |
| R-CS-CONTRAST | `dark` 與 `flatLight`(併入 `light` 後)各受檢配對達標:文字 4.5,圖示、輸入框邊框、拖曳球 3;半透明色先疊到其底色再算 | `unit-colorSelectColors` |
| R-CS-BTN | 確認鈕邊框 `btnBorderColor`、`btnBorderColorHover`、`btnBorderColorActive` 預設 `transparent`(與原呈現相同) | `unit-colorSelect`、`e2e-colorExamples` |
| R-CS-SIZE | `size`(須大於 0,預設 200)、`space`、`colorBlockSize`(須 0 以上,預設 10、20)無效時用預設;`btnPaddingStyle` 非物件時用預設(`boxed` 為 `{v:1,h:5}`,`flat` 為 `{v:4,h:12}`) | `unit-colorSelect`、`unit-colorSelectFlat` |
| R-CS-VALUE | `value` 不是可辨識之顏色時,面板以 `#FFFFFF` 起始、色塊旁文字顯示原值,不發 `input`;按確認鈕才以面板之色回寫。面板起始色取 `value` 之原字串,未改即確認發出該字串,不得先經 HSV 換算。可辨識而非 CSS 顏色之字串(如 `'#12'`)者,顯示它之各色塊(觸發區、原色、待選色)以 `toCssColor` 換算後上色,兩版面共用;CSS 顏色與不可辨識者照原字串,文字與送出者恆為原字串;本套件之色名(如 `red`、`blue darken-2`)先依色名表換算,其後以換算所得者為原字串.單獨使用之色彩元件(`WColorPickHsv`、`WColorPickHue`、`WColorPickHexagon`、`WColorPickHexagonGray`、`WColorPickStripe`、`WColorSelectPanel`、`WColorSelectPanelBlock`、`WColorSelectPanelHsva`)之顏色參數一律經 `colorOr`:不可辨識者(空字串、非字串、無法解析)以宣告之預設顯示,不拋錯,不自行送出 `input`(送出會以預設之色蓋掉父層之值),改為可辨識後同步;使用者操作時照常送出 | `unit-colorSelect`、`unit-colorSelectFlat`、`unit-colorSelectValue`、`e2e-colorPickHsvEmit`、`e2e-colorInvalid` |
| R-CS-TYPE | `type` 只認 `LUMP`,其他值皆為 `HSVA` | `unit-colorSelect`、`unit-colorSelectFlat` |
| R-CS-EYE | 螢幕取色以代號判定(R-LW-TAG,`rulebook_async.md` 9.1):收合或銷毀時作廢代號、重設載入狀態並中止。`flat` 取得之顏色保留目前透明度 | `e2e-colorSelect`、`e2e-colorSelectFlat` |

### 20.1.1 兩種版面之屬性

`panelMode` 只認 `flat`,其他值(含初始即給者)之 HTML 與未給時逐字相同(`unit-colorSelectFlat`)。版面不含建議尺寸:`size`、`space` 之預設兩版面相同。

| 作用 | 屬性 |
|---|---|
| 兩版面皆有作用 | `value`、`type`、`theme`、`size`、`space`、`colorBlock*`(3 個)、`showColorText`、`colorText*`、`panelBackgroundColor`、`menuIcon*`(3 圖示、3 色、尺寸)、`menuBorderRadius`、`menuText*`、`menuBackground*`、`borderColor`、`input*`(除下列 3 個)、`barSliderBackgroundColor`、`barSliderBackgroundColorHover`、全部 `btn*`、`outlineColorFocus`、`popupPlacementDist`、`labelContent`、`cmpZIndex`、`editable` |
| 只用於 `boxed` | `toolBackgroundColor`、`borderColorHover`、`borderColorActive`、`barProgColor`、`barProgBackgroundColor`、`barProgHeight`、`barSliderSize`、`inputTextWidth`、`inputTextHeight`、`inputLabelWidth`(`flat` 之欄寬與球徑由版面固定,各列才能對齊) |
| 只用於 `flat` | `panelBorderColor`、`panelBorderRadius`、`menuIconHsvaTooltip`、`menuIconLumpTooltip`、`menuIconEyeDropperTooltip`、`hueTooltip`、`alphaTooltip`、`colorBlockOriTooltip`、`colorBlockNewTooltip` |

新增屬性須歸入其一並於 JSDoc 註明,不得有「給了沒反應」而未註明者。測試:`unit-colorSelectFlat`(全部顏色互異地給予後各自出現;只用於 `boxed` 者給予後 HTML 相同)。

### 20.1.2 待選色之狀態與換算(兩版面共用)

單一擁有者 `src/js/colorSelectValue.mjs`;元件內不得另寫 HSV 或色碼換算,公式一律用 wsemi 之 `color`。

| 規則 | 內容 | 測試 |
|---|---|---|
| R-CS-STATE | 狀態為未取整之 `{h,s,v,a}`:h、s、v 取整後多半轉不回原本之 rgb(`#F519E1` 之 B 會由 225 變 227)。取整只用於顯示與鍵盤、滑桿之步階;由使用者改 r、g、b 者先取整再反算狀態 | `unit-colorSelectValue`、`unit-colorSelect`(只調透明度時 rgb 不變) |
| R-CS-KEEPHUE | 由顏色反算狀態時,灰階(s 為 0)沿用目前色相,黑色(v 為 0)沿用目前色相與飽和度,滑桿與游標才不跳動 | `unit-colorSelectValue`、`e2e-colorSelectFlat`、`unit-colorSelect` |
| R-CS-NOBACK | 外部傳入之顏色字串與「目前狀態轉出之字串」相同時不反算;不得改以「最後送出之值」比對,否則外部改走再改回時不更新 | `e2e-colorSelectFlat` |
| R-CS-INPUT | 數值框:有效數字(含數字字串)立即夾到該通道範圍而套用,無效者不改色;文字於輸入中照使用者所打,離焦或按 `Enter` 才換成目前值。透明度之小數位數由呼叫端給:`boxed` 之數值框至多 3 位(顏色字串所能載者),滑桿與 `flat` 為 2 位。`flat` 另於無效時標紅框與 `aria-invalid` | `unit-colorSelectInput`、`e2e-colorSelectFlat`、`unit-colorSelect` |
| R-CS-INPUTSYNC | `WColorSelectInput`(分區版面之數值區)以 `value` 為準,`value` 改變時與送出 `input` 後之 `$nextTick` 各比對一次顏色,依序取:①等於送出而尚未被採用者之顏色(父層採用,同步或稍後皆同;連續送出者依序採用)→ 該次送出時之狀態,不反算;②等於送出前之顏色(未採用,或以同一顏色之另一種寫法寫回)→ 還原送出前之狀態,不留下被拒者之色相與飽和度(否則會隨下一次改變一起送出);③其餘(父層改給另一顏色,或由外部改變)→ 由 `value` 反算,灰階與黑色依 R-CS-KEEPHUE 沿用目前狀態:送出當下即被改給另一個灰階者為剛輸入者,已依②還原後才改變者為送出前者 | `unit-colorSelectInput`〈父層對送出值之處置〉 |
| R-CS-INPUTSENT | 上列之送出紀錄(`___statesSent___`,非響應式)依送出先後保存,至多 100 筆,超過者捨棄最早者(父層恆不採用者會持續累積)。被採用者及其前者移除,其後者保留:同一輪內連續送出、父層稍後才依序採用者逐一還原各次之狀態,不因中間一次為黑色或灰階而失去色相與飽和度。由外部改為既非送出者、亦非送出前者之另一顏色時全部作廢,其後改回曾送出之顏色者依③反算,不還原當時之色相。「送出前之狀態」只於該次 `$nextTick` 之前有效,取第一筆相符者。只改到灰階或黑色之色相、飽和度而不送出者,尚未被採用之各筆於顏色不變時一併改變。所採用之值與目前顏色相同者,保留目前之狀態:連續送出兩筆同為黑色而色相不同者,父層之回填無從分辨是哪一筆,留下最後輸入者 | `unit-colorSelectInput`〈父層對送出值之處置〉 |
| R-CS-INPUTBAD | `WColorSelectInput` 之 `value` 不是可辨識之顏色時,起始為 `#FFFFFF`、執行中沿用目前狀態,皆不拋錯 | `unit-colorSelectInput`〈無效之value〉 |
| R-CS-INPUTW | `inputTextWidth` 預設 48(`WColorSelect`、`WColorSelectInput` 同值):8 列數值框皆能完整顯示 5 字元(`0.898`);滑桿寬為其餘,彈窗總寬不變 | `unit-colorSelectInput`、`e2e-colorSelect` |
| R-CS-HEX | `flat` 之色碼框收 3、6、8 碼,3 與 6 碼保留目前透明度;3 碼於離焦或按 `Enter` 才套用(打 6 碼途中不先變色)。以指標選色前先結束輸入,否則指標按下早於離焦,剛選之色會被該 3 碼蓋掉 | `unit-colorSelectValue`、`e2e-colorSelectFlat` |
| R-CS-BOXPICK | `boxed` 之選擇區(`WColorSelectPanelHsva`)以取整之 hsv 組色,且色相改變時會自行送出:非按住期間送出者不採用,亦不寫回 `valueBoxed`;調其透明度滑桿者只取透明度,rgb 沿用待選色,色域或色相任一受按者取整個顏色;所送出之字串原樣給回選擇區。色域游標(`WColorPickHsv`)以比例保存,改寬高時顏色不變、不送出 | `unit-colorSelect`(選擇區之多指操作與改變尺寸、只調透明度) |
| R-CS-HSVEMIT | `WColorPickHsv` 之 `input` 由監看與方法送出,不得於計算屬性或繪製中送出:處理函數於繪製中執行者,其內讀到之父層響應式資料會成為子元件之相依,寫回即循環。兩個監看之建立先後固定(先由外部值算游標位置,後由位置算色並送出)。同頁多個實例之處理函數讀寫同一清單時,每次操作之送出次數與單一實例相同,不出現無限更新警告;掛載時送出之次數不變.`WColorSelectPanelHsva` 以上次處理或送出之 `value` 原字串判斷是否為新值,不以換算後者比對(顏色名稱換算後恆不同,會一再視為新值) | `e2e-colorPickHsvEmit` |
| R-CS-PRESS | 按住期間由 `src/js/trackPress.mjs` 以 `pointerId` 追蹤:只計入按下時受理之指標,其全部放開或取消才結束,他指或手掌之放開、取消不影響;無 `pointerId` 者視為同一指標,無 `button` 者視為可按下。放開事件遺失者,由同一 `pointerType` 而 `isPrimary` 為 `true` 之下一次按下恢復:清掉該型之舊指標,因此無指標按住者視同先結束再按下(依序通知 `false`、`true`);不同 `pointerType` 互不影響。確認鈕之按住外觀與選擇區之按住判定同用;選擇區是否只調透明度(`panelPressedAlpha`)於通知 `true` 時重設 | `unit-trackPress`、`unit-colorSelect`(確認鈕之兩版面各案、多指、放開事件遺失)、`e2e-colorSelect`(拖曳途中另有手指觸碰) |

### 20.1.3 `flat` 之尺寸、停點與按鍵

| 規則 | 內容 | 測試 |
|---|---|---|
| R-CS-FLATSIZE | 尺寸只由 `src/js/colorSelectLayout.mjs` 之 `calcFlatLayout` 決定(內容寬不小於 160;圖示、色塊與其框線放不下時縮小;色域高為內容寬之 0.67),各列等寬、間距相同;兩種選色方式同高,切換時面板高度不變 | `unit-colorSelectLayout`、`unit-colorSelectFlat`、`e2e-colorSelectFlat` |
| R-CS-FLATFIT | 可視高度不足時,工具列與確認列留在彈窗內,只有其間之中段(色域或色票、滑桿、數值模式、通道)捲動,上下以邊線標示。此情形須觸發區上下兩側較大之空間至少 141px(各尺寸用預設時實測);不足者連兩列都放不下,改為整個面板捲動,可捲到確認鈕而點得到;彈窗不超出視窗。最小高度為 300 與觸發區上下兩側較大空間之小者(`getFlatMinHeight`),該空間仍不足時翻至另一側。高度足夠者之 DOM 結構雖多一層中段容器,畫面逐畫素不變。鍵盤移焦至中段未顯示之控制項時捲入可見。中段之捲軸為原生者,其寬加在內容之外,不擠壓內容。最小高度由兩版面共用之 `getPanelMinHeight` 決定 | `e2e-colorSelectFlat`〈窄畫面〉 |
| R-CS-BOXFIT | `boxed` 於可視高度不足時:彈窗同樣不超出視窗(最小高度取法同 R-CS-FLATFIT),選擇方式之選單區以下捲動,確認鈕固定於捲動區底部而恆可點(觸發區上下兩側較大之空間至少 137px,各尺寸用預設時實測);鍵盤移焦時避開該處捲入可見。高度足夠者之 DOM 與畫面與改前逐字、逐畫素相同:固定用之樣式只於捲動時加上 | `e2e-colorSelect`〈可視高不足〉、`unit-colorSelect`(夾具) |
| R-CS-STOPS | Tab 停點依序為:選色方式(單選群組)、取色鈕、色域、色相、透明度、數值模式(單選群組)、4 通道各一滑桿與輸入框、色碼框、確認鈕,共 16;`LUMP` 無色域、不支援取色之瀏覽器無取色鈕,各少 1。色票無鍵盤操作(色碼框與滑桿可得同一顏色) | `e2e-colorSelectFlat` |
| R-CS-SLIDER | 色域與滑桿為 `role="slider"`,帶 `aria-label`、`aria-valuenow`、`aria-valuemin`、`aria-valuemax`,色域另帶 `aria-valuetext`。左、下減而右、上增;h、r、g、b 每步 1,s、v、a 每步 0.01;`Shift`、`PageUp`、`PageDown` 為 10 步;`Home`、`End` 為兩端。色域左右改 s、上下與 `PageUp`、`PageDown` 改 v。帶 `Alt`、`Ctrl`、`Meta` 或組字中不處理(`isPlainKey`);已處理者 `preventDefault`,未使用之鍵不攔 | `e2e-colorSelectFlat` |
| R-CS-RADIO | 選色方式與數值模式用原生 `radio`(滿版透明置於項目上),同名群組之 `name` 每實例唯一;選色方式改變時發出 `update:type`,數值模式不發事件,每次展開回到 `RGBA` | `e2e-colorSelectFlat` |
| R-CS-TIP | 提示文字非字串者用預設;給空字串者不顯示提示窗,讀屏名稱仍用預設(控制項不得無名稱)。拖曳滑桿期間收起其提示窗(否則指標移到提示窗上之該次移動不送達,值停在前一點),放開後再移入才顯示 | `e2e-colorSelectFlat` |
| R-CS-EMIT | `input` 只於按確認鈕時發出一次(兩版面同);收合後才到之顏色不採用 | `e2e-colorSelectFlat`、`unit-colorSelect` |

### 20.2 無效數值視同未給

| 規則 | 內容 | 測試 |
|---|---|---|
| R-NUM-OR | 數值屬性以 `numOr(值, 預設, 範圍)`(`src/js/numOr.mjs`,判定同 wsemi `isenum`)取值;不得直接以 `cdbl` 或 `isNumber` 決定位置(`cdbl` 於無效時一律回 0 且收 `Infinity`,無法區分「給 0」與「無效」) | `unit-numOr` |
| R-NUM-DEFAULT | 無效值視同未給、用宣告預設:`WProgressBar`、`WProgressCircle` 之 `value` 0;`WSlider` 之 `value` 0、`valueMin` 0、`valueMax` 100、`valueStep` 1(0 亦視同未給);`WColorPickAlpha` 之 `value` 1;`WPickSurface` 之 `locLeft`、`locTop` 0;分割面板 `ratio` 0.5、`ratioMin` 0、`ratioMax` 1(`Triple` 之 `ratio1` 1/3、`ratio2` 2/3,上下限同) | `unit-invalidNumber` |
| R-NUM-NOEMIT | 無效值只改呈現,不回寫:`.sync`、`v-model` 綁定者不得因此收到事件 | `unit-invalidNumber` |
| R-NUM-SEG | `WSegmentsVertical`:起訖任一無效之項目不繪製(區塊、刻度、標籤、文字)且不計入範圍,其他項目之索引不變(以 `items` 之索引,不以繪製清單之序);`valueMin`、`valueMax` 無效者由有效項推算,仍無法取得時不繪製刻度與標籤;`convertValueToY` 於無效或無範圍時回 `NaN`,兩端相等時回 0 | `unit-invalidNumber` |
| R-NUM-VALID | 有效值(Number 型別)之 DOM 與改版前逐字相同(改前版產製之夾具 `fixture-numberPlain.json`,不得由現行版重產);例外三項:`WSlider` 之 `valueStep` 為 0、`WSlider` 之 `valueMin` 與 `valueMax` 相等、`WSegmentsVertical` 之兩端相等(改前以 0 為除數而得 `NaN`)。數字字串視為該數字,改前部分元件不收 | `unit-invalidNumber` |

盤點(2026-12-24 實跑):

- `git grep -nE "numOr\(" -- src/components`:36 筆、11 檔(WColorPickAlpha 1、WColorSelect 4、WPanelDivideHorizontal 3、WPanelDivideVertical 3、兩個 Triple 各 6、WPickSurface 2、WProgressBar 1、WProgressCircle 1、WSegmentsVertical 5、WSlider 4)。
- `git grep -nE "getColorVar\(" -- src/components`:3 筆(WColorSelectFlatCore、WPanelScrollyCore、WTooltip)。

### 20.3 `WListHorizontal` 之底線

| 規則 | 內容 | 測試 |
|---|---|---|
| R-LH-LINE | 底線位置與寬度於作用項、`items`(含就地改文字)、`enableActive`、尺寸改變時,皆待繪製後重算;作用項不變而項目重新排序、增減時須跟到新位置。掛載時直接位於作用項而不過場(R-S9,`rulebook_transition.md`) | `unit-listHorizontal`、`unit-mountTrans` |
| R-LH-NONE | 無作用項、作用項不在項目內、`enableActive` 為 false 者收起底線(只收寬度,左位置不動);作用項移除後加回即恢復 | `unit-listHorizontal` |
| R-LH-CLICK | `enableActive` 為 false 時點擊只發出事件,不改內部作用項 | `unit-listHorizontal` |

已知限制:尺寸偵測以元件整體之寬高為準;字型大小以過場改變而整體寬高不變時,過場末段項目寬度之變動不會再觸發重算,底線可差約 2px。

## 二十一、`WDrawer` 依寬度自動切換(2026-12-24;晚於 2.5.120)

名詞:

- **目前寬度**:`afloatByFix` 為 `false` 時為組件寬,組件可見(寬高皆大於 0)才有效;為 `true` 時為視窗可視寬,大於 0 即有效,與組件是否可見無關。
- **前次寬度**:元件自記之上一次有效之目前寬度與其量測對象(組件或視窗),存於非響應式實例欄位 `___widthPre___`;從未量得者為「初次」。
- **窄**為小於 `switchWidth`,**寬**為大於等於 `switchWidth`。

### 21.1 判定時點與結果(R-DA-1)

表中未列之組合一律不動作;每次切換至多發出一次 `input` 與一次 `update:afloat`。

| 時點 | 寬度 | `autoSwitchToHide` | `autoSwitchToShow` | `autoSwitchToFloat` | `autoSwitchToFix` |
|---|---|---|---|---|---|
| 初次量得有效寬度 | 窄 | 開啟者收合 | — | 開啟且佔版者改浮動 | — |
| 初次量得有效寬度 | 寬 | — | 關閉者開啟(與 Hide 同開者不動作,R-DA-8) | — | — |
| 變窄(小於前次寬度) | 窄 | 開啟者收合 | — | 開啟且佔版者改浮動 | — |
| 變寬(大於前次寬度) | 寬 | — | 關閉者開啟(與 Hide 同開者只限由組件收合者,R-DA-8) | — | 由組件造成之浮動回復佔版 |
| 每次開啟抽屜 | 窄 | — | — | 佔版者改浮動 | — |
| 每次開啟抽屜 | 寬 | — | — | — | 由組件造成之浮動回復佔版 |
| 寬度與前次相同 | 任一 | — | — | — | — |

### 21.2 其他規則

| 規則 | 內容 |
|---|---|
| R-DA-0 | 四個 `autoSwitchTo*` 皆未開啟者,DOM、樣式、事件與過場不受寬度判定影響(掛載階段不過場依 R-DA-6,與四者無關);`resize` 事件之內容與次數不論是否開啟皆不變,原樣轉發 |
| R-DA-2 | 變窄或變寬一律以前次寬度與目前寬度比較,不取事件之 `smode`、`sold`:由隱藏恢復顯示者其 `smode` 恆為 `larger`,`afloatByFix` 而組件寬不變者恆為 `''`。量測對象於執行中改變(改 `afloatByFix`)者,其後第一次量測只更新前次寬度 |
| R-DA-3 | 同一次判定中由 `autoSwitchToHide` 收合者不再改為浮動、不發 `update:afloat(true)`;是否浮動於下次開啟時判定 |
| R-DA-4 | 每次開啟(`value` 由 `false` 變 `true`,不分由誰)依開啟當下之目前寬度判定,並記為前次寬度;不可見者依前次寬度;從未量得者留待初次判定。掛載時即開啟者於掛載當下記為前次寬度,其後依變窄變寬判定。`switchWidth` 於執行中改變時不立即判定,於下一個時點採用新值 |
| R-DA-5 | 呼叫端以 `afloat=true` 指定之浮動不回復佔版(`___afloatFromAuto___`) |
| R-DA-6 | 掛載階段之版面改變不經 0.3 秒過場,開啟者之撐開區、抽屜本體、半透明層、投影與拖曳寬度之分隔線自第一個可見幀起即為終值,不得一部分到位而一部分滑入;初次判定為收合者抽屜不在任何一幀出現。掛載階段:自掛載起至第一次有效之尺寸事件後兩次 `requestAnimationFrame` 為止(隱藏中掛載者因此至首次可見後;事件送達當下寬或高暫為 0 者,自復原後之再量〔R-DA-9〕起算);`afloatByFix` 為 `true` 而根元素當下量不到寬或高者(只作浮層,不會有尺寸事件)才改於掛載後兩次為止,量得到者同上;其後才給寬高者已結束,之後之尺寸事件不使其重複結束。此判定只有一份(`endMountingNoSize`),用於掛載時、執行中改為 `true` 時、每次開關時;末者使掛載時量得到而於第一次尺寸偵測之前變為量不到者亦會結束(該次開關仍立即到位,其後照常過場)。解除前一刻才開關者仍立即到位。`requestAnimationFrame` 不觸發(背景分頁)期間掛載階段不結束,開關仍立即到位,`state` 照樣落定。掛載時 `value` 即為 `true` 者初始渲染即為終態,`state` 自始為 `opened`;其間之開啟由 `hidden` 直接為 `opened`(不經 `opening`),收合經 `hiding` 至 `hidden` 而投影立即移除,不分由呼叫端或組件;多次開關以最後一次為準。`value` 為非布林值者依真假值取初始狀態。掛載當下抽屜寬即以組件寬為限。先以高 0 或隱藏掛載者,量到寬度之前不顯示(通常數十毫秒內)。其後之切換照常過場,滑入完成後 `state` 才成為 `opened` |
| R-DA-7 | `switchWidth` 以 `numOr(v, 340)` 讀取;`autoSwitchTo*` 只有 `true` 才算開啟。不發事件、不加警告 |
| R-DA-8 | 判定當下 `autoSwitchToShow` 與 `autoSwitchToHide` 皆為 `true` 時,只恢復由組件收合之抽屜(`___hideFromAuto___`,抽屜一經開啟即清除);只開 `autoSwitchToShow` 者不分由誰關閉 |
| R-DA-9 | 寬度一律讀當下者,不取尺寸事件所報者。兩者不同時(事件待送期間寬度又變),或事件送達當下寬或高為 0 者,於下一幀繪製後再量一次,與前次寬度不同才重新判定;否則寬度改回所報之值時偵測器視為未變而不再發事件,抽屜停在錯誤狀態。再量期間另以 `ResizeObserver` 記下偵測器於該幀所見者,再量時之寬度與其不同(繪製後又變)即再排定一次,相同即停止,不逐幀重複;不支援 `ResizeObserver` 者只再量一次。重複排定者只有最後一次有效;實例已銷毀者不動作。抽屜寬(不超出組件寬)之上限亦取自計算當下之版面,再量時之寬度與其不同即重算,否則抽屜停在依暫時寬度所得之寬。再量時之切換會發出事件,監聽者於其中銷毀本元件者,不再掛上觀察器 |

作法之要點:

- 四段切換集中於 `switchByWidth`(`resizePanel` 與 `mounted` 之 `$nextTick` 呼叫)與 `switchByOpen`(`toggleValue` 開啟時,於「被較晚之切換取代則放棄」之後、寫入 `opening` 之前呼叫);改浮動與回復佔版各一個函數,兩處共用。
- **尚未量得寬度時之遮蔽**:開啟 Hide、Show、Float 任一而尚未量得者,`divPanel` 加 `opacity:0`。`afloatByFix` 為 `true` 者不得加:根元素高 0 而只作浮層時偵測器永不發事件,會一直看不見。不用 `visibility:hidden`:呼叫端於 `mounted` 對內容聚焦會失敗。
- **掛載時即開啟者之初始狀態**:`data()` 依 `value` 取各旗標之終值,不以掛載後切換達成;首次渲染沒有前一個樣式可供過場(同 `WListExpandItem`)。沒有 `window` 之環境建立實例時亦同,且不呼叫 `toggleValue`,不輪詢等待 `$el`。半透明層直接以開啟之狀態建立,沒有前一個不透明度可沿用,故 `overlayOpacity` 於交給樣式之前以 `numOr(v, 0.45)` 取值(R-NUM-DEFAULT):無效值原樣交給瀏覽器會被忽略而成為不透明,蓋住內容區。
- **掛載階段不過場**(`noTrans`)初始即為 `true`,只由 `endMounting`(`src/js/endMountTrans.mjs`,R-S9)解除一次,以連續兩次 `requestAnimationFrame` 解除,不以毫秒計;不於各時點另行暫停:呼叫端可能於第一次尺寸事件之前即依自量之寬度收合。其間之收合沒有過場事件,直接視為過場已結束,不走 `settleState` 之逾時兜底。解除前先讀一次版面:兩次之間才開關者已套用而尚未繪製,不先讀則瀏覽器自舊值起過場,而 `state` 已是 `opened`。
- **掛載當下之抽屜寬**於 `mounted` 重算,只看寬不看高:高為 0 者其後給高時,繪製早於尺寸事件。
- **再量一次**(`recheckWidth`,由 `saveWidthPre` 排定)於 `requestAnimationFrame` 之後之巨任務才量,不在其回呼內量:回呼內尚未經該幀之尺寸偵測,同一幀內稍後才改回者會漏掉。

**不新增選項之理由**:需求為「窄容器中開頁即正確」。「每次以寬度判定」直接成為預設,不另設開關:原行為使同一寬度因操作先後不同而得兩種結果。「只於初次過窄時收合」亦不另設:Hide 與 Float 同開已使初次過窄者先收合、其後開啟為浮動、變寬回復;另設者只差在掛載後才變窄時不收合,又會使同一寬度有兩種結果。

### 21.3 規則 ↔ 測試

除註明者外皆於 `e2e-drawerAutoSwitch`,下列為其 `describe`。

| 規則 | 測試 |
|---|---|
| R-DA-0 | 〈resize事件與未開選項〉:四個選項皆未給者之各操作與不加遮蔽樣式、`resize` 事件之次數與內容 |
| R-DA-1 | 〈初次量得有效寬度〉(窄寬、799 與 800、以高 0 掛載、高為 0 期間不判定、寬為 0 而高大於 0 不判定、先隱藏後顯示、四者皆開、事件晚於父層 `mounted`、父層不回寫 `value`);〈變寬而仍窄、變窄而仍寬〉(表中未列之組合不動作);〈每次開啟〉;〈右側抽屜〉;〈afloatByFix〉之根元素高 0。變窄與變寬另見 `e2e-drawerOverlap` 之兩案 |
| R-DA-2 | 〈變寬而仍窄、變窄而仍寬〉(窄寬範圍內變寬不當成變窄,寬版範圍內變窄不當成變寬);〈由隱藏恢復顯示〉(`display:none`、`keep-alive`);〈afloatByFix〉之組件寬固定、執行中改 `afloatByFix`;〈resize事件與未開選項〉 |
| R-DA-3 | 〈同一次判定收合者不再浮動〉;〈初次量得有效寬度〉之四者皆開 |
| R-DA-4 | 〈每次開啟〉(改 `switchWidth`、變窄與開啟同時發生、掛載後隨即變窄);〈由隱藏恢復顯示〉之隱藏期間開啟、從未量得;〈初次量得有效寬度〉之主執行緒忙碌時才首次可見 |
| R-DA-5 | 〈resize事件與未開選項〉之 `afloat=true`;〈回復佔版後由呼叫端指定之浮動〉 |
| R-DA-6 | `e2e-drawerInitial`(逐幀取樣:掛載時即開啟之各種位置與浮動、掛載後、第一次尺寸事件之前與事件內之開關〔事件送達時點以注入固定〕、尺寸事件遲到或作廢後仍為高 0、`autoSwitchToHide` 先於尺寸事件判定、顯示與開啟同時發生、其後之開關照常過場、以固定定位浮動而根元素有寬高者於第一次尺寸事件內之開關〔早、晚;掛載後才改為固定定位〕、`afloatByFix` 而根元素高 0 或寬 0、`overlayOpacity` 之各種值;〈掛載階段內多次開關〉、〈掛載階段內以真滑鼠操作〉、〈掛載階段之結束〉〔解除前一刻、寬或高暫為 0、執行中改 `afloatByFix`、高 0 者其後才有高、有高者隨即變為高 0、`requestAnimationFrame` 不觸發、README 所載之滑入時點〕、〈掛載階段中被銷毀或停用〉、〈value 為非布林值〉);`unit-drawerNoWindow`(沒有 `window` 之環境);〈首幀〉(逐幀取樣;解除暫停延後以注入重現;成為 `opened` 當下沒有進行中之過場;另可以 `W_CPU_RATE`、`W_REPEAT` 降速重複);〈afloatByFix〉之根元素高 0(不得遮蔽);〈resize事件與未開選項〉之遮蔽樣式(何者加、量得後移除) |
| R-DA-7 | 〈無效之屬性值〉 |
| R-DA-8 | 〈Hide與Show同開〉;〈無效之屬性值〉之 `autoSwitchToHide` 為 `'false'`;〈由隱藏恢復顯示〉之只開 Show |
| R-DA-9 | 〈尺寸事件待送期間寬度又變〉(測試頁扣住待送之事件,使先後固定):寬度改回、寬或高暫為 0 後復原、來回改變兩次,各含窄變寬與寬變窄;再量之切換事件中銷毀 |

### 21.4 盤點

`git grep -nE "autoSwitchTo|smode" -- src/components`(2026-12-24 實跑:3 檔)

| 檔 | 站點 | 判準 |
|---|---|---|
| `WDrawer.vue` | `autoSwitchTo*` 之判定只在 `switchByWidth`、`canSwitchToFloat`、`canSwitchToFix` 與遮蔽用之 `useUnmeasuredStyle`,皆以 `=== true` 比較;`smode` 只出現於註解 | 已套;新增判定時點者一律呼叫 `switchByWidth` 或 `switchByOpen`,不另讀 `smode` |
| `WPanelDivideMulti.vue` | `resize` 事件之 `smode` 以上次發出者重算 | 刻意不套(只轉發事件,不切換版面) |
| `WTextareaCore.vue` | 寬度改變時重算高度 | 刻意不套(只看寬度有無改變,不分變窄變寬) |

已知限制:

- 不可見期間開啟,且寬度於不可見期間由窄變寬,而未開 `autoSwitchToFix` 者,恢復顯示後停在浮動。
- `afloatByFix` 而根元素高 0 者偵測器不發事件,只於初次與每次開啟時判定;其間改變視窗寬不切換。隱藏中者同,於恢復顯示時判定。
- 根元素須有自己之版面盒:使用端給 `display:contents` 者恆量不到寬度,也沒有尺寸事件,開啟 Hide、Show、Float 任一者之內容區與抽屜一直不顯示(R-DA-6 之遮蔽),未開啟者之開關一直不過場(掛載階段不結束)。
- 第一次尺寸事件晚於第一次繪製:呼叫端於該事件內才收合者(不分佔版、浮動與 `afloatByFix`),抽屜於事件送達前以開啟之狀態可見(通常一至二幀),其後直接消失而不滑出。要完全不顯示者於 `mounted` 收合,或用 `autoSwitchToHide`。
- 隱藏(寬為 0)中掛載而抽屜寬大於組件寬、且未開啟 Hide、Show、Float 任一者,恢復顯示後至尺寸事件送達前(約一幀),抽屜寬未以組件寬為限。
