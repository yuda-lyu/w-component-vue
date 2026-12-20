# 規則帳本:捲動面板之軸向

本檔為 `WPanelScrolly`／`WPanelScrollyCore` 之捲動軸向(`direction`)與其附屬功能(含 `WGroupChipCheck`／`WGroupChipRadio` 之捲動模式)之規則、站點與已知限制。索引見 `rulebook.md`。

## 十五、`WPanelScrolly` 之捲動軸向(Gitea #374、#375 第一階段)

> 狀態:**生效**(晚於 2.5.116)。`WGroupChipCheck`／`WGroupChipRadio` 之捲動模式(第二階段)見十六。

### 15.1 站點

| 站點 | 職責 |
|---|---|
| `src/components/WPanelScrollyCore.vue` | 單一擁有者:偵測、捲軸、雙向同步、滾輪、`scrollToElement` |
| `src/components/WPanelScrolly.vue` | 對外包裝:轉傳屬性、事件與 `scrollToElement`;`direction` 為 `x`／`xy` 時根元素加 `min-width:0` |
| 使用 `WPanelScrolly` 之元件(盤點:`git grep -lE "w-panel-scrolly\|WPanelScrolly" -- src/components`,現為 `WDynamicList`、`WJsonView`、`WListExpand`、`WListExpandItem`、`WListVertical`,另 `WComponentVue.vue` 僅匯出) | 皆不傳 `direction`,走預設縱向 |

### 15.2 規則

| 規則 | 內容 |
|---|---|
| **R-SCR-DEFAULT** | `direction` 預設 `'y'`;非 `'x'`、`'xy'` 之值一律視為 `'y'`。`'y'` 之樣式字串與行為同加入水平軸前(DOM 僅多 Vue 之 `v-if` 註解佔位,無元素、無視覺差)。 |
| **R-SCR-SHARED** | 兩軸之偵測、同步、待套用值、捲軸條與覆蓋式捲軸處理共用同一份函式(以軸鍵 `AXES` 為參數),不另抄一份。 |
| **R-SCR-HIDE-NATIVE** | 原生捲軸以外層裁掉(殼層多出原生捲軸寬高),另以獨立之 8px 細捲軸呈現,透明度沿用 `barOpacity`／`barOpacityHover`。 |
| **R-SCR-SYNC** | 捲軸與內容雙向同步、不互相回授:`x`／`xy` 以 `\|捲軸 − 殼層\| < 1` 之回聲守衛(僅游標位於殼層時略過);`y` 維持原鎖定邏輯。 |
| **R-SCR-BARPOS** | 水平捲軸縱向位置:`barAt='content'`(預設)位於內容下緣(扣 `clipPadding.bottom`)、不超出面板底;`'panel'` 位於面板最底。覆蓋式捲軸(手機)置於面板外裁掉。 |
| **R-SCR-CORNER** | 兩軸皆溢出且非覆蓋式捲軸時,兩條捲軸各讓出右下角 8px,互不重疊。 |
| **R-SCR-WHEEL** | 滾輪轉橫捲僅於 `direction='x'` 且 `wheelToX` 非 `false`;已被 `preventDefault`、帶修飾鍵、`\|deltaX\| ≥ \|deltaY\|`、游標下子元素該方向可縱捲、無橫向可捲或已到該端者不攔(交由原生與頁面)。 |
| **R-SCR-INTOVIEW** | `scrollToElement` 以 `getBoundingClientRect` 與 `scrollTop`／`scrollLeft` 計算,不用 `scrollIntoView`(不捲動頁面);非內容子元素或面板未呈現時回 `false`,成功回 `true`;祖先 `transform` 縮放時依版面座標換算;第二參數 `opt.margin.{top,right,bottom,left}`(px,非有限非負數視為 0)為目標外側須一併捲入之距離(供陰影不被裁)。 |
| **R-SCR-DETECT-TAB** | 量原生捲軸寬之隱藏元素 `divDetect`(`overflow:scroll`)帶 `tabindex="-1"`,不成為 Tab 停點(Chromium 會讓可捲且無可聚焦子元素之元素可鍵盤聚焦)。 |
| **R-SCR-PENDING** | `scrollLeft` 與 `scrollTop` 各自持待套用值,規則同 `rulebook_async.md` R-LW-PENDING。 |
| **R-SCR-CLIPPAD** | `clipPadding` 僅於 `x`／`xy` 套用,非有限非負數視為 0(數字字串可)。 |
| **R-SCR-EVENT** | `update:scrollLeft` 與 `changeScrollLeft` 僅於具水平軸時發出／作用;`change-infor` 之 `sli`、`sln`、`cw`、`cwe` 僅 `x`／`xy` 附帶;捲動事件之來源以 `'barX'` 區分水平捲軸。 |

### 15.3 規則 → 測試

| 規則 | 測試檔 | 案例(描述區塊) |
|---|---|---|
| R-SCR-DEFAULT | `unit-panelScrollyDirection` | 未給 direction: 縱向版不變(6 案) |
| R-SCR-SHARED、R-SCR-HIDE-NATIVE、R-SCR-SYNC、R-SCR-BARPOS、R-SCR-CORNER、R-SCR-WHEEL、R-SCR-INTOVIEW、R-SCR-PENDING、R-SCR-CLIPPAD、R-SCR-EVENT | `unit-panelScrollyDirection` | 水平(direction=x)、兩向(direction=xy)、切換 direction、原生捲軸不佔版面、直接掛載 Core、捲動值待套用期間(替身 `waitFun` 閘門)(共 53 案含上列 6 案) |
| R-SCR-DETECT-TAB | `unit-panelScrollyDirection` | 直接掛載 `WPanelScrollyCore` 之預設:第一次 Tab 即到內容 |
| 範例頁(`AppZoneWPanelScrolly.vue` 之水平、兩向範例) | `e2e-panelScrolly`(2 案) | 真滑鼠拖捲軸;標準圖 `test/pics/panel-scrolly/` 僅 win32 比對 |

量原生捲軸佔位需瀏覽器不帶 `--hide-scrollbars`:`launchBrowser({ showScrollbars: true })`。

### 15.4 已知限制(文件化)

- `x`／`xy` 之內容寬度為 `max-content`(不自動換行);需換行者由內容自行限寬。面板寬隨父容器,shrink-to-fit 之父容器須另給寬度。`viewHeightMax` 於 `x` 不作用、於 `xy` 為高度上限;未提供寬度上限屬性。
- `clipPadding` 只提供上下;左右留白由使用端內容自行 padding。
- 觸控沿用原生捲動。
- 覆蓋式捲軸(手機)之自訂捲軸置於面板外裁掉(與縱向版同)。
- 內容清空(高為 0)時面板高保留清空前之值(同縱向版:內容 `offsetHeight` 為 0 視為隱藏中,不更新)。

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
