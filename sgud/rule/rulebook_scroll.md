# 規則帳本:捲動面板之軸向

本檔為 `WPanelScrolly`／`WPanelScrollyCore` 之捲動軸向(`direction`)與其附屬功能(含 `WGroupChipCheck`／`WGroupChipRadio` 之捲動模式)之規則、站點與已知限制。索引見 `rulebook.md`。

## 十五、`WPanelScrolly` 之捲動軸向(Gitea #374、#375 第一階段)

> 狀態:**生效**(晚於 2.5.116)。`WGroupChipCheck`／`WGroupChipRadio` 之捲動模式(第二階段)見十六。R-SCR-BAR-TAB、R-SCR-OUTER-CLIP(Gitea #380,晚於 2.5.118)為其後補入,量測表見 15.5。

### 15.1 站點

| 站點 | 職責 |
|---|---|
| `src/components/WPanelScrollyCore.vue` | 單一擁有者:偵測、捲軸、雙向同步、滾輪、`scrollToElement` |
| `src/components/WPanelScrolly.vue` | 對外包裝:轉傳屬性、事件與 `scrollToElement`;`direction` 為 `x`／`xy` 時根元素加 `min-width:0` |
| 使用 `WPanelScrolly` 之元件(盤點:`git grep -lE "w-panel-scrolly\|WPanelScrolly" -- src/components`,現為 `WDynamicList`、`WJsonView`、`WListExpand`、`WListExpandItem`、`WListVertical`,另 `WComponentVue.vue` 僅匯出) | 皆不傳 `direction`,走預設縱向 |

### 15.2 規則

| 規則 | 內容 |
|---|---|
| **R-SCR-DEFAULT** | `direction` 預設 `'y'`;非 `'x'`、`'xy'` 之值一律視為 `'y'`。`'y'` 之行為與版面同加入水平軸前(DOM 僅多 Vue 之 `v-if` 註解佔位,無元素、無視覺差;外層之樣式字串自 #380 起改為 clip 版,見 R-SCR-OUTER-CLIP,版面矩形經量測相同)。 |
| **R-SCR-SHARED** | 兩軸之偵測、同步、待套用值、捲軸條與覆蓋式捲軸處理共用同一份函式(以軸鍵 `AXES` 為參數),不另抄一份。 |
| **R-SCR-HIDE-NATIVE** | 原生捲軸以外層裁掉(殼層多出原生捲軸寬高;外層為 `overflow:clip`,見 R-SCR-OUTER-CLIP),另以獨立之 8px 細捲軸呈現,透明度沿用 `barOpacity`／`barOpacityHover`。 |
| **R-SCR-SYNC** | 捲軸與內容雙向同步、不互相回授:`x`／`xy` 以 `\|捲軸 − 殼層\| < 1` 之回聲守衛(僅游標位於殼層時略過);`y` 維持原鎖定邏輯。 |
| **R-SCR-BARPOS** | 水平捲軸縱向位置:`barAt='content'`(預設)位於內容下緣(扣 `clipPadding.bottom`)、不超出面板底;`'panel'` 位於面板最底。覆蓋式捲軸(手機)置於面板外裁掉。 |
| **R-SCR-CORNER** | 兩軸皆溢出且非覆蓋式捲軸時,兩條捲軸各讓出右下角 8px,互不重疊。 |
| **R-SCR-WHEEL** | 滾輪轉橫捲僅於 `direction='x'` 且 `wheelToX` 非 `false`;已被 `preventDefault`、帶修飾鍵、`\|deltaX\| ≥ \|deltaY\|`、游標下子元素該方向可縱捲、無橫向可捲或已到該端者不攔(交由原生與頁面)。 |
| **R-SCR-INTOVIEW** | `scrollToElement` 以 `getBoundingClientRect` 與 `scrollTop`／`scrollLeft` 計算,不用 `scrollIntoView`(不捲動頁面);非內容子元素或面板未呈現時回 `false`,成功回 `true`;祖先 `transform` 縮放時依版面座標換算;第二參數 `opt.margin.{top,right,bottom,left}`(px,非有限非負數視為 0)為目標外側須一併捲入之距離(供陰影不被裁)。 |
| **R-SCR-DETECT-TAB** | 量原生捲軸寬之隱藏元素 `divDetect`(`overflow:scroll`)帶 `tabindex="-1"`,不成為 Tab 停點(Chromium 會讓可捲且無可聚焦子元素之元素可鍵盤聚焦)。 |
| **R-SCR-BAR-TAB**(Gitea #380) | 自訂捲軸(`divBar`、`divBarX`,class `sb`)帶 `tabindex="-1"`,不為 Tab 停點(同原生捲軸;機制同 R-SCR-DETECT-TAB:Chromium 會讓可捲且無可聚焦子元素之元素可鍵盤聚焦),滑鼠按下仍可聚焦。鍵盤捲動不變:內容無可聚焦元素時內容殼 `divShell` 為唯一停點,方向鍵、PageUp／PageDown、Home／End 捲動內容並帶動捲軸;內容有可聚焦元素時 Tab 只依序走內容項(Shift+Tab 反向),聚焦者由內容殼捲入。依賴此行為之元件(`WDynamicList`、`WListVertical`、`WListExpand`、`WTree`、`WTextSelect`、`scrollable` 之 `WGroupChipCheck`／`WGroupChipRadio`)Tab 停點少一個(`xy` 少兩個),README〈Breaking changes〉已列。 |
| **R-SCR-OUTER-CLIP**(Gitea #380) | 外層裁切殼(`styleOuter`)不為捲動容器:`overflow:clip`(`y` 為 `overflow-x:clip`;`x`／`xy` 為 `overflow:clip`)搭 `display:flow-root`(保留原 `hidden` 之區塊格式化脈絡:避讓浮動、不與子元素邊距合併),使焦點、`scrollIntoView`、網址錨點只能捲動內容殼,外層 `scrollTop`／`scrollLeft` 恆為 0。以 `CSS.supports('overflow','clip')` 偵測(`src/js/supportsOverflowClip.mjs`,`styleOuter` 計算時查;與 `WPanelDivideMulti` 共用,規則帳本十八 R-PD-CLIP,不各寫一份),不支援者(Chrome／Edge 90、Firefox 81、Safari 16 之前)退回 `hidden`、不加 `display`(同修前,含修前之外層位移)。**不用 CSS 後備寫法**:Vue 2 將 `:style` 字串解析為物件,同屬性之重複宣告(`overflow:hidden; overflow:clip`)後者覆蓋前者,瀏覽器不支援時整條失效,故以 JS 偵測。外層 inline style 之字串因此改變(宣告次序隨套用路徑而異,測試只比宣告集合);`y` 之外層計算後 `overflow-y` 由 `auto`(`hidden` 使另一軸計算為 `auto`)變 `visible`(`clip` 不然),外層高為內容殼高、其內無縱向溢出,版面矩形經量測相同。 |
| **R-SCR-COLOR**(晚於 2.5.120) | 捲軸顏色由 `barColor`、`barColorHover`(滑鼠進入面板時;未給者同 `barColor`)決定,縱橫捲軸共用;樣式表以 `var(--w-scrolly-bar-color, rgba(0,0,0,0.3))` 取用,變數只設於捲軸元素 `.sb` 本身(不設於面板根元素,否則內容內之另一個捲動面板會繼承)。未給、無效、恰為預設色者不輸出變數,DOM 與未提供時逐字相同;`convertColor` 可收之名稱有效。軌道固定透明。 |
| **R-SCR-PENDING** | `scrollLeft` 與 `scrollTop` 各自持待套用值,規則同 `rulebook_async.md` R-LW-PENDING。 |
| **R-SCR-CLIPPAD** | `clipPadding` 僅於 `x`／`xy` 套用,非有限非負數視為 0(數字字串可)。 |
| **R-SCR-EVENT** | `update:scrollLeft` 與 `changeScrollLeft` 僅於具水平軸時發出／作用;`change-infor` 之 `sli`、`sln`、`cw`、`cwe` 僅 `x`／`xy` 附帶;捲動事件之來源以 `'barX'` 區分水平捲軸。 |

### 15.3 規則 → 測試

| 規則 | 測試檔 | 案例(描述區塊) |
|---|---|---|
| R-SCR-DEFAULT | `unit-panelScrollyDirection` | 未給 direction: 縱向版不變(6 案) |
| R-SCR-SHARED、R-SCR-HIDE-NATIVE、R-SCR-SYNC、R-SCR-BARPOS、R-SCR-CORNER、R-SCR-WHEEL、R-SCR-INTOVIEW、R-SCR-PENDING、R-SCR-CLIPPAD、R-SCR-EVENT | `unit-panelScrollyDirection` | 水平(direction=x)、兩向(direction=xy)、切換 direction、原生捲軸不佔版面、直接掛載 Core、捲動值待套用期間(替身 `waitFun` 閘門)(共 53 案含上列 6 案) |
| R-SCR-DETECT-TAB | `unit-panelScrollyDirection` | 直接掛載 `WPanelScrollyCore` 之預設:第一次 Tab 即到內容 |
| R-SCR-BAR-TAB、R-SCR-OUTER-CLIP(Tab／Shift+Tab、聚焦、鍵盤捲動) | `unit-panelScrollyDirection` | 〈自訂捲軸不為 Tab 停點、外層裁切殼不被捲動(Gitea #380)〉兩種原生捲軸寬(寬 15、寬 0)× 三向(`y`、`x`、`xy`)× 5 案 = 30 案:`.sb` 帶 `tabindex=-1` 且內容無可聚焦元素時 Tab／Shift+Tab 只停內容殼;內容有可聚焦元素時只依序停內容項;程式聚焦 `.sb`、五種對齊之 `scrollIntoView`、網址錨點皆不捲外層(目標由內容殼捲入可見);方向鍵與 PageDown 捲動內容並帶動捲軸;聚焦末個可聚焦元素之內容殼捲動位置同原生 `overflow:auto` 純 div(對照組)。 |
| R-SCR-OUTER-CLIP(樣式與退回) | `unit-panelScrollyDirection` | 〈外層裁切殼之樣式與退回(Gitea #380)〉5 案:支援時外層為 `clip` 且 `display:flow-root`(三向);`CSS.supports` 為假、非函式、無 `CSS` 時退回 `hidden`;只回答 `overflow:clip` 一項時才採用;clip 與 hidden 之版面矩形相同(三向,另含左側浮動元素之案) |
| R-SCR-OUTER-CLIP(紅燈基準) | 修前版(`W_SRC_DIR` 指向改前 `src`) | 同檔以修前 `src` 執行,新增之 Tab 停點、外層位移與 clip 樣式案轉紅,見 `state_changes.md` 之數字 |
| R-SCR-COLOR | `unit-panelScrollyDirection`(〈捲軸顏色〉)、`unit-getColorVar`、`e2e-panelScrolly`(範例頁) | 平時與滑鼠移入之計算後 `scrollbar-color`、滑塊底色(`::-webkit-scrollbar-thumb`);三向;無效值;執行中改值;同頁兩色;巢狀未給者仍為預設 |
| 範例頁(`AppZoneWPanelScrolly.vue` 之水平、兩向範例) | `e2e-panelScrolly`(2 案) | 真滑鼠拖捲軸;標準圖 `test/pics/panel-scrolly/` 僅 win32 比對 |

量原生捲軸佔位需瀏覽器不帶 `--hide-scrollbars`:`launchBrowser({ showScrollbars: true })`。

### 15.4 已知限制(文件化)

- `x`／`xy` 之內容寬度為 `max-content`(不自動換行);需換行者由內容自行限寬。面板寬隨父容器,shrink-to-fit 之父容器須另給寬度。`y`／`xy` 之顯示區高度取自使用端給外框之高度(`WPanelScrolly` 無 `viewHeightMax`);`WPanelScrollyCore` 之 `viewHeightMax` 於 `x` 不作用、於 `y`／`xy` 為高度上限;未提供寬度上限屬性。
- `clipPadding` 只提供上下;左右留白由使用端內容自行 padding。
- 觸控沿用原生捲動。
- 覆蓋式捲軸(手機)之自訂捲軸置於面板外裁掉(與縱向版同)。
- 內容清空(高為 0)時面板高保留清空前之值(同縱向版:內容 `offsetHeight` 為 0 視為隱藏中,不更新)。
- 外層為 `clip` 之前提:瀏覽器支援 `overflow:clip`(Chrome／Edge 90、Firefox 81、Safari 16 起);較舊者退回 `hidden`,外層仍可被聚焦、`scrollIntoView`、錨點捲動而使內容整體位移(同修前,README〈Breaking changes〉已載)。偵測於 `styleOuter` 計算時進行(元件掛載時之結果,執行中瀏覽器能力不變)。
- 自訂捲軸 `tabindex="-1"` 後,捲軸本身不能以鍵盤操作(原生捲軸亦然);鍵盤使用者改以內容殼之方向鍵、PageUp／PageDown、Home／End。內容殼僅於其內無可聚焦元素時為 Tab 停點(瀏覽器行為);內容有可聚焦元素者,鍵盤捲動靠聚焦該些元素。
- 聚焦內容中僅部分可見之元素時,Chrome 之聚焦捲動不一定把它整個捲入(`xy` 之末項實測只露出左緣約 38px;同內容之原生 `overflow:auto` 純 div 相同),本元件不另處理;測試以原生對照組之捲動位置為準,不假設整個可見。

### 15.5 外層裁切殼被捲動之路徑全集(Gitea #380 實測)

以真瀏覽器(Playwright headless shell)逐路徑量「外層、捲軸外殼、根元素之 `scrollTop`／`scrollLeft` 是否非 0」及 Tab 序中有無 `.sb`。兩種原生捲軸寬(15、0)× 14 組態:`y` 4(無／有可聚焦項、寬內容、高項)、`x` 4(無／有可聚焦項、內容不溢出、`clipPadding`＋`barAt='panel'`)、`xy` 6(無／有可聚焦項、`clipPadding`＋`barAt='panel'`、僅橫溢出、僅縱溢出、高項)。儲存格為「修前(2.5.118)有位移之組態數／該向組態數」,**修後全部為 0 且 Tab 序無 `.sb`**。量測腳本為一次性探針(Tab 路徑至多按 80 次,內容項數更多者之 Tab 欄只涵蓋前段,結構同)。

| 路徑 | 寬 15:`y`／`x`／`xy` | 寬 0:`y`／`x`／`xy` | 處置 |
|---|---|---|---|
| Tab、Shift+Tab(停在 `.sb` 並捲外層) | 3/4、3/4、4/6 | 3/4、3/4、4/6 | R-SCR-BAR-TAB(`.sb` 帶 `tabindex=-1`);另 R-SCR-OUTER-CLIP 兜底 |
| 程式 `.focus()` 自訂捲軸 | 0/4、0/4、0/6 | 4/4、3/4、6/6 | **`tabindex` 擋不住**(可程式聚焦),靠 R-SCR-OUTER-CLIP |
| `scrollIntoView()` 預設對齊 | 0/4、1/4、5/6 | 0/4、1/4、4/6 | R-SCR-OUTER-CLIP |
| `scrollIntoView({block:'start',inline:'start'})` | 4/4、1/4、6/6 | 4/4、1/4、6/6 | R-SCR-OUTER-CLIP |
| `scrollIntoView` center | 1/4、0/4、6/6 | 1/4、0/4、5/6 | R-SCR-OUTER-CLIP |
| `scrollIntoView` end、nearest | 0 | 0 | 不會(對齊於殼內即足) |
| 網址錨點(`#id`) | 0/4、1/4、5/6 | 0/4、1/4、4/6 | R-SCR-OUTER-CLIP |
| 聚焦內容項(含高於面板之項)`focus()` | 0 | 0 | 不會(由內容殼吸收) |
| 鍵盤(方向鍵、PageUp／PageDown、Home／End、空白鍵;焦點在殼或內容項) | 0 | 0 | 不會 |
| 滾輪(含到端後之連鎖捲動) | 0 | 0 | 不會 |
| 選取拖曳之自動捲動 | 0 | 0 | 不會 |
| 滑鼠按下／拖曳 `.sb`(寬 0 時捲軸置於外層外,不可命中) | 0 | 0 | 不會 |
| 元件方法 `scrollToElement` | 0 | 0 | 不會(以 `scrollTop`／`scrollLeft` 計算,不用 `scrollIntoView`,R-SCR-INTOVIEW) |

修前位移量:寬 0 時 Tab／`.focus()` 使外層位移 8px(`y` 為水平、`x`／`xy` 為垂直);寬 15 時 `scrollIntoView` 之位移為 6～15px(外層溢出量為原生捲軸寬高,`y` 亦有水平方向);`x` 加 `clipPadding` 者垂直 10px。修後之對照:網址錨點使內容殼確實捲動(外層為 0),證明量測有鑑別力。

`tabindex="-1"` 只擋 Tab 路徑;其餘路徑(程式聚焦、`scrollIntoView`、錨點)為瀏覽器對「任一被聚焦或被捲入之後代」逐層捲動所有捲動容器之行為,只有使外層不成為捲動容器(`overflow:clip`)才能根除,故兩規則並行。

## 十六、`WGroupChipCheck`／`WGroupChipRadio` 之不換列橫向捲動(Gitea #374、#375 第二階段)

> 狀態:**生效**(晚於 2.5.117)。

### 16.1 站點

| 站點 | 職責 |
|---|---|
| `src/components/WGroupChipCheck.vue` | 屬性 `scrollable`、`scrollAlign`;`scrollBind` 組出陰影清單與作用中清單;未啟用時以功能型元件原樣渲染 slot |
| `src/components/WGroupChipRadio.vue` | 宣告同名屬性(經 `$props` 轉傳予 Check) |
| `src/components/WGroupChipScrollCore.vue` | 內部元件,單一擁有者:預留邊距推算、負外距抵銷、作用中捲入 |
| `src/js/getBoxShadowExtent.mjs` | 解析計算後 `box-shadow` 字串為四向外延(跳過 `inset`) |

### 16.2 規則

| 規則 | 內容 |
|---|---|
| **R-GCS-OFF** | 僅 `scrollable === true` 啟用;其他值(含未給、字串)之 DOM、樣式字串、行為與加入前相同。 |
| **R-GCS-PAD** | 預留邊距(`clipPadding` 與左右內距)由實際會套用之陰影(`shadowActive`+`shadowActiveStyle`、`shadow`+`shadowStyle`)經瀏覽器計算後樣式推得,不寫死陰影像素;下限 3px(焦點外框),下邊另不小於捲軸厚度 8px。 |
| **R-GCS-COMPENSATE** | 上下預留以負外距抵銷,版面高同未啟用(可捲時另讓出 8px);抵銷區不接指標事件,按鈕列與捲軸各自接回。 |
| **R-GCS-ALIGN** | `scrollAlign` 僅 `'center'` 置中,其他值靠起點;放不下時一律由起點排列。 |
| **R-GCS-INTOVIEW** | 作用中變更(初始、外部改值、點選、鍵盤)、按鈕列寬或面板寬改變時,以 `scrollToElement(ele, { margin })` 捲入可見範圍;複選以最後變為作用中者為準;僅取消作用不捲動並放棄目標;面板未呈現時保留待捲入,尺寸改變時再試;不捲動頁面。 |

### 16.3 規則 → 測試

| 規則 | 測試檔 |
|---|---|
| R-GCS-OFF、R-GCS-PAD、R-GCS-COMPENSATE、R-GCS-ALIGN、R-GCS-INTOVIEW、R-SCR-INTOVIEW 之 `margin` | `unit-groupChipScroll`(40 案;夾具 `test/tools/fixture-groupChipPlain.json` 為修改前之 DOM;含 props 型別與預設之契約案) |
| 陰影字串解析 | `unit-boxShadowExtent`(6 案) |
| 入口元件註冊(`WComponentVue.vue` 逐一匯入並註冊 `src/components` 內之檔,含內部元件) | `unit-componentRegistry`(1 案) |
| `opt.margin`、R-SCR-DETECT-TAB | `unit-panelScrollyDirection` |
| 範例頁(`AppZoneWGroupChipCheck.vue`、`AppZoneWGroupChipRadio.vue` 之兩例) | `e2e-groupChipScroll`(3 案);標準圖 `test/pics/group-chip-scroll/` 僅 win32 比對 |

### 16.4 已知限制

- 左右兩端之按鈕依陰影範圍內縮(預設約 20px),不抵銷;陰影畫在其後之內容之上。
- 捲動模式下按鈕不換列,`group` 與 `shiftLeft`／`shiftRight` 之相接樣式照舊。
- 使用 `v-model` 之值須在 `items` 內才捲入(值不在清單者不捲動)。
