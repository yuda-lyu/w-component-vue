# 規則帳本:圖片與選單清單、屬性之數值讀取、拾取面

本檔為 `WImageCascading` 之載入與排列、清單元件於過濾後之索引、全套件「以組件屬性為來源之數值」之讀取方式與站點表、拾取面 `WPickSurface` 之定值。索引見 `rulebook.md`。

## 二十二、圖片清單與選單清單(2026-12-26;晚於 2.5.121)

### 22.1 圖片清單 `WImageCascading`

| 規則 | 內容 | 測試 |
|---|---|---|
| R-IMC-RELOAD | 以 `images` 之內容(載入當下之複本)比對:內容改變(換陣列、就地增減或改寫)者重新載入並排列;內容不變而換參照者不重新請求。載入中又改變者,前一次尚在下載者解除事件、尚未開始者不再開始,其後到達之結果一律不採用 | `e2e-imageCascading`〈images改變〉 |
| R-IMC-SETTLE | 成功與失敗皆計入完成。完成後改變寬度只重排已載入者,不重新請求;載入期間改變寬度者,已下載者以同一元素重新量測,不重新請求 | `e2e-imageCascading`〈載入失敗與改變寬度〉 |
| R-IMC-DESTROY | 銷毀時取消待執行之刷新、作廢載入中者並移除其隱藏容器。前一張剛完成而佇列尚未續行時作廢(銷毀或換圖)者,佇列仍會執行下一張,故每張於開始下載前再判一次是否已作廢 | `e2e-imageCascading`〈銷毀〉、〈images改變〉 |

單一擁有者:`startLoad`(唯一發出載入者)、`arrangeImages`(唯一排列者)、`cancelLoad`。載入紀錄 `___load___` 不宣告於 `data`,為非響應式。

### 22.2 過濾後之索引不得用於原陣列

| 規則 | 內容 | 測試 |
|---|---|---|
| R-LST-REALIND | 元件以過濾、分組或捲動切片後之清單繪製者,原陣列之索引一律隨包裝物件帶出(`WListCheck` 之 `kitemOri`),或以項目之鍵查找;不得以繪製清單之序號取原陣列,亦不得以內容反查(內容重複者恆得第一筆) | `e2e-listCheckQuery`、`unit-invalidNumber`(刻度) |
| R-LST-SAME | `WListCheck`、`WListRadio` 之勾選以項目內容為準:內容完全相同之項目視為同一項,單選與多選皆各筆一併顯示勾選,多選時再點任一筆即各筆一併取消;`input` 只含該內容一次,只有 `click` 之 `kitem` 分得出所點者。勾選之記錄一律以內容相同之第一筆代表(`itemsIndex`,由 `createEqualIndex` 建立;各列之第一筆由包裝物件之 `kitemFirst` 帶出),顯示(`getCheck`)、切換(`clickItem`)與 `input` 皆只認該筆 | `e2e-listCheckQuery`〈內容重複〉、`unit-itemInputs` |
| R-LST-QUERY | 關鍵字過濾逐項判斷:物件取 `queryKeysPickForObjItem` 所指各鍵(預設 `text`),其餘(字串、數字字串)取項目本身;字串與物件可混用。混用時之顯示文字仍由首項是否為物件決定(原有行為) | `e2e-listCheckQuery`〈可過濾〉 |

盤點(2026-12-26,`src/components` 全部清單類元件):

| 站點 | 繪製所用之清單 | 結論 |
|---|---|---|
| `WListCheck.vue` `clickItem`(`WListRadio` 轉傳) | `WDynamicList` 過濾後之列 | 有缺陷,已修:`click` 之 `item` 為所點者,`kitem` 為 `items` 內之序號,由包裝物件帶出 |
| `WSegmentsVertical.vue` 相接刻度 | 以 `groupBy` 分組後之鍵 | 同型(鍵一律為字串),已修:取組內第一筆之原值,傳入格式函數者維持原型別 |
| `WListVertical.vue`、`WTextSuggestCore.vue` | 過濾後之列 | 不以序號取原陣列,事件所帶之項目正確;事件之第二個參數為**繪製清單**之序號(原有行為,未載於屬性說明,未改) |
| `WListExpand.vue` | `items` 本身 | 不適用:無過濾 |
| `WTree.vue`、`WJsonView.vue` | 過濾後之列 | 不適用:以節點之鍵查找 |

## 二十三、屬性之數值讀取:站點表(2026-12-26;晚於 2.5.121)

二十之 R-NUM-OR、R-NUM-DEFAULT、R-NUM-NOEMIT 擴及全套件。

| 規則 | 內容 | 測試 |
|---|---|---|
| R-NUM-ALL | 來源為組件屬性、指令值或 `vo` 上設定之數值,凡用於運算、比較、計次、陣列長度、計時,或傳給不只組成 CSS 之函數者(23.6 之甲類),使用前一律經 `numOr` 轉為數字,每元件每屬性只於一處換算(計算屬性 `use<屬性名>`,只用一次者於該處):有效數字與數字字串取該數字;`null`、`undefined`、`''`、純空白、布林、`NaN`、`Infinity`、非數字字串、十六進位等寫法、物件與陣列視同未給而取宣告預設,不夾限。預設為「不設限」或「不輸出」者以 `null` 表示。只組成單一 CSS 值者(乙類)除 23.6 所列已套用者外不套用,為已知限制(23.5) | `unit-invalidProps`、`unit-invalidNumber`、`unit-numOr` |
| R-NUM-TIMER | 毫秒值用 `{ use: 'timer' }`(0 至 2147483647):超出者瀏覽器視為 0 而立即觸發,故亦視同未給 | `unit-invalidProps`〈毫秒〉、`unit-createTransitionState` |
| R-NUM-LEN | 可給數字或 CSS 長度之屬性用 `lenOr(值, 預設)`(同檔具名匯出):有效數字與數字字串為 `<數字>px`;其餘非空白字串原樣(`'50%'`、`'2rem'`);`Infinity`、`'0x10'`、`' '` 等取預設 | `unit-numOr`、`unit-invalidProps` |
| R-NUM-ONCE | 檢查之值即使用之值:讀一次、存區域變數,不得檢查後又用原屬性值 | (審碼) |

### 23.1 盤點指令與計數

`grep -rnE "isNumber\(|isnum\(|Number\(|parseFloat\(|parseInt\(" src --include=*.vue --include=*.mjs | grep -v "/AppZone"`:改前 112 筆,改後 49 筆(65 筆改用 `numOr`／`lenOr`,47 筆留用;`numOr.mjs` 與 `WTree`(量測高度)各 1 筆為新增)。

`git grep -cE "(numOr|lenOr)\(" -- src/components src/js`:元件 52 檔 196 筆;`src/js` 除 `numOr.mjs` 外 8 檔 16 筆(2026-12-27)。

以搜尋式找屬性之使用處者,樣式須含「`-` 緊接屬性名」(`${a/2-shift}`):以 `[\w-]` 為前後界之樣式會把減號當成名稱之一部分而漏掉。

### 23.2 由既有檢查改用者(65 筆)

| 檔 | 筆數 | 屬性 → 無效時所取之值 |
|---|---|---|
| `WButtonChip` | 4 | `prog` → `null`(不顯示進度;超出 0～100 亦同) |
| `WButtonCircle` | 1 | `borderRadius` → `'50%'` |
| `WDrawer` | 3 | `drawerWidthMax` → 組件寬;`drawerWidthMin` → 0 |
| `WGroupBaggage` | 1 | `connLineZoneWidth` → 120 |
| `WImageCascading` | 2 | `imageWidthSoft` → 不使用;`imageWidth` → 300 |
| `WImageLazy` | 3 | `width`、`height`、`ratio` → 視同未給,由另兩者換算;`ratio` 不大於 0 而只給寬度者亦同 |
| `WPanelBulge` | 1 | `contentPadding` → 0px |
| `WPanelDivideHorizontal`、`WPanelDivideVertical` | 8 | 各區尺寸上下限 → 不設限 |
| `WPanelDivideHorizontalTriple`、`WPanelDivideVerticalTriple` | 18 | 同上;單區之限制無效者取 `section*Min`／`section*Max` |
| `WPanelDivideMulti` | 1 | `sectionWidthMin` 等 4 個 → 不設限;`selectProps.width` → 自動 |
| `WPanelLabelItem` | 2 | `labelWidth`、`labelHeight` → 自動 |
| `WPanelScrollyCore` | 3 | `clipPadding.top`、`clipPadding.bottom`、`scrollToElement` 之 `opt.margin` → 0(原已合規,改用共用函數) |
| `WSegmentsVertical` | 4 | 項目之起訖 → 不繪製該項;`titleShift`、`textShift` → 自動 |
| `WSlider`、`WTooltip` | 4 | `tooltipBorderRadius`、`borderRadius` → 4;`minWidth`、`maxWidth` → 不設限 |
| `WTextCore`、`WTextareaCore` | 2 | `height` → 不輸出 |
| `WTree` | 5 | `viewHeightMax` → 自動調整高度(屬性說明所載);`defaultDisplayLevel` → 全部展開;`operatePanelHeight` → 由 `operateItemHeight` 換算;`operateItemHeight` → 42 |
| `src/js/domRipple.mjs` | 1 | `timeDuration` → 1000 |
| `src/js/panelDivideLayout.mjs` 之 `toCount` | 2 | `WPanelDivideMulti` 之 `cols`、`rows` → 1(改前 `'0x10'` 被當成 16) |

原以 wsemi `ispint`、`isp0int` 檢查者:`WImageCascading.colNum` → 依寬度自動計算、`WLevelGrade.tickDig` → 照原值顯示。兩函數對 `Infinity` 與 `'0x10'` 皆回 `true`(改前 `colNum` 給 `Infinity` 時頁面停住),故須先經 `numOr` 再檢查是否為整數。

原本完全沒有檢查(不在上列搜尋之內)而一併改用者:`WPopup.transitionTime` 200、`WImageLazy.delay` 300 與 `numRetryMax` 10、`WProgressBar.continuousPeriod` 100 與 `continuousIncrease` 12、`WTimeminuteCore` 之 `hourMin` 8、`hourMax` 18、`minuteInter` 15、`WTextIntCore.valueMax` 不設限(0 為有效上限)、`WDynamicList` 之 `itemMinHeight` 24、`itemsPreload` 5、`viewHeightMax` 400、`WPanelScrollyCore.viewHeightMax` 400、`WDialog.ratioHeightMax` 0.9、`WColorPickStripe.colorNum` 10(大於 10000 者亦同,每色一個方格)、`WExplorer.treeDefItemHeight` 30、`buildPopper` 之 `transitionTime` 200、`createTransitionState` 之時間 0、`parseDirection` 與 `parseSpace` 之各方向。

### 23.3 刻意不套用(48 筆)

| 站點 | 筆數 | 理由 |
|---|---|---|
| `WButtonChip`、`WButtonCircle`、`WGroupIconCheck` 之透明度 | 3 | 來源為顏色字串解析之結果,不是屬性 |
| `WColorSelectFlatCore` | 2 | 來源為元件自己之待選色文字,已由 `colorSelectValue.mjs` 檢查 |
| `WDrawer` 之 `dwMax` 判斷 | 2 | 來源為量測值或已經 `numOr` 者,判斷「尚量不到」 |
| `WDynamicList`、`WListExpandItem`、`WPanelScrollyCore`、`WTree`(高度) | 9 | 來源為量測值或回調結果,判斷「有無量得」 |
| `WTree.isKey`、`WJsonView`(鍵與內容)、`cvCellText`、`autoComparator` | 5 | 判斷資料內容之型別,`NaN`、`Infinity` 亦為須照原樣顯示之資料 |
| `WLevelGrade` | 2 | 界值 `Infinity` 為「不設上限或下限」之合法寫法:參與判定,顯示時照原值,有限數才依 `tickDig` 取位 |
| `WSegmentsVertical.useValueMin`／`useValueMax` 之判斷 | 1 | 來源為已經 `numOr` 者 |
| `WTimedayCore` | 10 | 來源為已檢查之日期字串之各段 |
| `buildPopper`、`domZIndex`、`getBoxShadowExtent` | 3 | 來源為瀏覽器之計算樣式 |
| `panelDivideLayout.mjs` | 10 | 純計算函數,入口(`toCount` 用 `numOr`,`parseLayout` 自行檢查)已檢查,上下限由呼叫端以 `numOr` 給數字或 `null` |
| `verifyInputValue.mjs` | 1 | 判斷自訂檢測函數之回傳契約(數字或字串) |

新增來源為屬性之數值時一律用 `numOr`／`lenOr`,並於 `unit-invalidProps` 之 `PARAMS` 加一列。

### 23.4 輸入 → 改前 → 應然

| 站點 | 輸入 | 改前 | 應然(改後) |
|---|---|---|---|
| `WTimeminuteCore` | `hourMin='8'`、`hourMax='18'` | 沒有任何可選之時分 | 同 8、18 |
| 〃 | `hourMin=8`、`hourMax='18'` | 選到 23:30(`'18'+1` 為 `'181'`) | 同 8、18 |
| `WGroupTags` | 已有 `'a'`,輸入 `'a '` | 加入第二個 `'a'` | 視為重複 |
| `WTextIntCore` | `valueMax=0` | 等於沒有上限 | 上限為 0 |
| 〃 | `valueMax='5'`,輸入 9 | 發出字串 `'5'` | 發出數字 5 |
| `WLevelGrade` | 界值 `Infinity` | 顯示 1.797e308 | 顯示 `Infinity` |
| `WDynamicList` | `itemMinHeight='24'` | 座標為字串相接 | 同 24 |
| `binarySearch` | 取值皆為 `NaN` | 拋錯 | 回 `null`(查無) |
| `WPanelScrollyCore` | `viewHeightMax=null` | 高度為 0,內容看不見 | 同未給(400) |
| `WDialog` | `ratioHeightMax=null` | 高度比例為 0 | 同未給(0.9) |
| `WPopup`、`buildPopper` | `transitionTime='200'` | 等候 `'200100'` 毫秒 | 同 200 |
| 計時類 | 大於 2147483647 | 立即觸發 | 取預設 |
| `WColorPickStripe` | `colorNum=Infinity` | 無限迴圈,頁面停止回應 | 取 10 |
| `WTree`、`WJsonView` | 有資料後 `data=null` | 留著舊資料 | 清空 |
| `WJsonView` | 0 列 | 列號寬為 `-Infinity` | 同 1 列 |
| `WProgressBar` | `continuousIncrease=NaN` | 位置為 `NaN%` | 以 12 前進 |
| `WImageLazy` | `width=100`、`ratio=0` | 高度為無限大 | 視同未給 `ratio` |
| `parseSpace` | `{v:'5',h:NaN}` | `0px NaNpx 0px NaNpx` | `5px 0px 5px 0px` |
| 〃 | `{h:4}` 取物件 | `top`、`bottom` 為字串 `'0'`(`WExplorer` 之高度成為 `'3000'`) | 四方向皆為數字 |
| 〃 | `ext.left='3'` | 與基底以字串相接 | 相加 |
| `verifyInputValue` | 自訂函數未回傳、`opt=null` | 拋「讀取 undefined 之屬性」 | 拋固定訊息 |
| `WTextCore`、`WTextareaCore`、`WPanelBulge`、`WTree` | `'0x10'`、`Infinity`、`' 20 '` | `0x10px`、`Infinitypx`、` 20 px`(無效之 CSS) | 前兩者取預設,後者 20px |
| 分割面板 | `leftWidthMin=Infinity` | 分割比為無限大 | 不設限 |

有效值(Number 型別)之 DOM 與計算樣式改前改後相同:`unit-invalidNumber` 之夾具與 `unit-invalidProps`〈數字字串視同數字〉守住;另於改版當時以兩版對拍驗過。唯一例外為 `WJsonView`:列號格多一個行內樣式 `min-width: 4px`(改前算得 `-Infinitypx` 而被瀏覽器略去),各元素之位置、尺寸與其餘計算樣式相同。

### 23.5 已知限制

- `WTimeminuteCore` 之有限而不成立者(負數、小數、起迄顛倒、間隔 0)照舊沒有選項,不取預設。
- `WTree.data`、`WJsonView.data` 自始即無效者,畫面同空資料;未曾給過有效資料前不觸發清除。
- `WDynamicList`、分割面板(`WPanelDivideMulti` 以外)、`WImageCascading` 之寬度只於資料或尺寸改變時讀取,執行中單獨改這些屬性不立即生效(原有行為)。
- 乙類未套用者 191 個(23.6 標「未套用」者):無效值時該項樣式不生效(無效值寫入樣式後由瀏覽器略去),不等於宣告預設;使用端須給數字或數字字串。2026-12-28 cv1672 以 `WListCheck` 之 11 個屬性試作「由宣告自動產生已換算之計算屬性」並量測:打包後大小 +0.04%,掛載 500 個 +12.81%(2,244.7 → 2,532.3 毫秒;15 輪中 13 輪較慢),更新一次 +8.39%(1,035.5 → 1,122.4 毫秒;15 輪中 10 輪較慢),兩項耗時皆逾事先所定之 5% 上限(各 15 次之中位數,交錯執行),故不套用。同一份打包檔自比亦差 6%,當時之量測只能確定掛載變慢,更新是否變慢未能確定。另一設計(轉傳而上下層預設相同者由下層換算,全套件 90 個計算屬性)於同一元件為大小 +0.25%、掛載 +4.76%、更新 +3.87%,只作參考,未據以套用。

### 23.6 全部數值屬性之分類(2026-12-28;516 個)

以程式列出宣告型別含 `Number` 之全部屬性,再逐一判讀用途。轉傳給子元件者追到末端,依末端歸類。

| 類 | 定義 | 個數 |
|---|---|---|
| 甲 | 用於運算、比較、計次、陣列長度、計時,或傳給不只組成 CSS 之函數 | 276,全數已套用(本輪 147,前輪或原有 129);未套用 0 |
| 乙 | 只組成單一 CSS 值或圖示尺寸 | 229(已套用 38;未套用 191,已知限制,見 23.5) |
| 不適用 | 顯示或輸入之內容,不是設定 | 11 |

轉傳而兩端宣告預設不同者,甲類 0 個(不同者無效時會取到子元件之預設)。甲類各屬性之無效值與執行中改變,由 `unit-invalidProps`(`PARAMS`,以及須開彈窗、拖曳、打字才看得到者之各案)、`unit-invalidNumber`(比例、`value` 與其上下限)守住;另有兩處:`WImageCascading.numParallel` 在 `e2e-imageCascading`,`WTooltip` 之觸控毫秒在 `unit-buildPopperTrigger`(只驗部分無效值,換算與 `transitionTime` 為同一函數)。

| 元件 | 屬性 | 預設 | 類 | 處置 |
|---|---|---|---|---|
| `WBadge` | `text` | `''` | 不適用 | 顯示或輸入之內容 |
| `WBadge` | `borderRadius` | `10` | 乙 | 未套用 |
| `WBadge` | `borderWidth` | `1` | 乙 | 未套用 |
| `WButtonChip` | `iconSize` | `22` | 乙 | 未套用:圖示尺寸與等高之最小高度 |
| `WButtonChip` | `prog` | `null` | 甲 | 已套用(前輪或原有):計算前以 `numOr` 換算,無效者不顯示進度 |
| `WButtonChip` | `borderRadius` | `30` | 乙 | 未套用:各角圓角 |
| `WButtonChip` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WButtonChip` | `shiftLeft` | `0` | 甲 | 已套用(前輪或原有):由 `parseSpace` 換算,無效者為 0 |
| `WButtonChip` | `shiftRight` | `0` | 甲 | 已套用(前輪或原有):由 `parseSpace` 換算,無效者為 0 |
| `WButtonCircle` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WButtonCircle` | `borderRadius` | `'50%'` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WButtonCircle` | `borderWidth` | `0` | 乙 | 未套用 |
| `WButtonCircle` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WCheckbox` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WColorPickAlpha` | `value` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WColorPickAlpha` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickAlpha` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WColorPickAlpha` | `cursorSize` | `7` | 甲 | 已套用(本輪):轉傳,由 `WPickSurface.cursorSize` 換算 |
| `WColorPickHexagon` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHexagonGray` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHexagonGray` | `space` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WColorPickHsv` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHsv` | `height` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHsv` | `cursorSize` | `14` | 甲 | 已套用(本輪):無效者取 `14` |
| `WColorPickHue` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHue` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WColorPickHue` | `cursorSize` | `7` | 甲 | 已套用(本輪):轉傳,由 `WPickSurface.cursorSize` 換算 |
| `WColorPickStripe` | `colorNum` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WColorPickStripe` | `width` | `200` | 乙 | 未套用 |
| `WColorPickStripe` | `height` | `20` | 乙 | 未套用 |
| `WColorSelect` | `panelBorderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WColorSelect` | `size` | `200` | 甲 | 已套用(前輪或原有):無效者取 `200` |
| `WColorSelect` | `space` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WColorSelect` | `colorBlockSize` | `20` | 甲 | 已套用(前輪或原有):無效者取 `20` |
| `WColorSelect` | `colorBlockBorderWidth` | `1` | 甲 | 已套用(前輪或原有):轉傳,由 `WColorSelectFlatCore.colorBlockBorderWidth` 換算 |
| `WColorSelect` | `menuIconSize` | `20` | 甲 | 已套用(前輪或原有):轉傳,由 `WColorSelectFlatCore.menuIconSize` 換算 |
| `WColorSelect` | `menuBorderRadius` | `4` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectFlatCore.menuBorderRadius` 換算 |
| `WColorSelect` | `inputBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WColorSelectFlatCore.inputBorderRadius` |
| `WColorSelect` | `inputTextWidth` | `48` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.inputTextWidth` 換算 |
| `WColorSelect` | `inputTextHeight` | `18` | 乙 | 已套用(前輪):轉傳至 `WColorSelectInput.inputTextHeight` |
| `WColorSelect` | `inputLabelWidth` | `12` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.inputLabelWidth` 換算 |
| `WColorSelect` | `barProgHeight` | `4` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.barProgHeight` 換算 |
| `WColorSelect` | `barSliderSize` | `10` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.barSliderSize` 換算 |
| `WColorSelect` | `popupPlacementDist` | `5` | 甲 | 已套用(前輪或原有):無效者取 `5` |
| `WColorSelect` | `btnBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WColorSelectFlatCore.btnBorderRadius` |
| `WColorSelect` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WColorSelectFlatCore` | `size` | `200` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `space` | `10` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `colorBlockSize` | `20` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `colorBlockBorderWidth` | `1` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `menuIconSize` | `20` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `menuBorderRadius` | `4` | 甲 | 已套用(本輪):無效者取 `4` |
| `WColorSelectFlatCore` | `inputBorderRadius` | `4` | 乙 | 未套用:輸入框圓角 |
| `WColorSelectFlatCore` | `btnBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WColorSelectInput` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectInput` | `menuBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WGroupChipRadio.borderRadius` |
| `WColorSelectInput` | `inputBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WText.borderRadius` |
| `WColorSelectInput` | `inputTextWidth` | `48` | 甲 | 已套用(本輪):無效者取 `48` |
| `WColorSelectInput` | `inputTextHeight` | `18` | 乙 | 已套用(前輪):轉傳至 `WText.height` |
| `WColorSelectInput` | `inputLabelWidth` | `12` | 甲 | 已套用(本輪):無效者取 `12` |
| `WColorSelectInput` | `barProgHeight` | `4` | 甲 | 已套用(本輪):轉傳,由 `WSlider.progHeight` 換算 |
| `WColorSelectInput` | `barSliderSize` | `10` | 甲 | 已套用(本輪):無效者取 `10` |
| `WColorSelectPanel` | `size` | `200` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectPanelBlock.size` 換算 |
| `WColorSelectPanel` | `space` | `10` | 乙 | 未套用 |
| `WColorSelectPanelBlock` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectPanelBlock` | `spaceGray` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WColorSelectPanelBlock` | `spaceAlpha` | `8` | 甲 | 已套用(本輪):無效者取 `8` |
| `WColorSelectPanelHsva` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectPanelHsva` | `space` | `10` | 甲 | 已套用(本輪):無效者取 `10` |
| `WConfirm` | `contentIconSize` | `40` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WConfirm` | `minWidth` | `200` | 乙 | 未套用:轉傳至 `WDialog.minWidth` |
| `WConfirm` | `maxWidth` | `500` | 甲 | 已套用(本輪):無效者取 `500` |
| `WDialog` | `dialogZIndex` | `2000` | 甲 | 已套用(本輪):無效者取 `2000` |
| `WDialog` | `minWidth` | `200` | 乙 | 未套用 |
| `WDialog` | `maxWidth` | `1000` | 甲 | 已套用(本輪):無效者取 `1000` |
| `WDialog` | `ratioHeightMax` | `0.9` | 甲 | 已套用(前輪或原有):無效者取 `0.9` |
| `WDialog` | `panelBorderRadius` | `4` | 乙 | 未套用 |
| `WDialog` | `headerHeight` | `56` | 甲 | 已套用(本輪):無效者取 `56` |
| `WDrawer` | `drawerWidth` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WDrawer` | `drawerWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WDrawer` | `drawerWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `vo.getPanelEffWidth(` |
| `WDrawer` | `overlayOpacity` | `0.45` | 乙 | 未套用:透明度 |
| `WDrawer` | `drawerZIndex` | `1000` | 甲 | 已套用(本輪):無效者取 `1000` |
| `WDrawer` | `drawerBarSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WDrawer` | `drawerBarBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WDrawer` | `switchWidth` | `340` | 甲 | 已套用(前輪或原有):無效者取 `340` |
| `WDropfiles` | `timeTransition` | `0.3` | 乙 | 未套用 |
| `WDropfiles` | `borderRadius` | `6` | 乙 | 未套用 |
| `WDropfiles` | `borderWidth` | `1` | 乙 | 未套用 |
| `WDynamicList` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `400` |
| `WDynamicList` | `itemMinHeight` | `24` | 甲 | 已套用(前輪或原有):無效者取 `24` |
| `WDynamicList` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):無效者取 `5` |
| `WExplorer` | `treeWidth` | `250` | 甲 | 已套用(本輪):無效者取 `250` |
| `WExplorer` | `treeWidthMin` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WDrawer.drawerWidthMin` 換算 |
| `WExplorer` | `treeWidthMax` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WDrawer.drawerWidthMax` 換算 |
| `WExplorer` | `treeDefItemHeight` | `30` | 甲 | 已套用(前輪或原有):無效者取 `30` |
| `WExplorer` | `treeDefaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.defaultDisplayLevel` 換算 |
| `WExplorer` | `treeIndent` | `0.7` | 甲 | 已套用(本輪):無效者取 `0.7` |
| `WExplorer` | `treeFolderIconSize` | `20` | 乙 | 未套用:圖示尺寸,另交給 slot |
| `WExplorer` | `treeDrawerBarSize` | `2` | 甲 | 已套用(本輪):轉傳,由 `WDrawer.drawerBarSize` 換算 |
| `WExplorer` | `treeToggleIconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WExplorer` | `lineBetweenPathAndListWidth` | `1` | 乙 | 未套用 |
| `WExplorer` | `listDefItemHeight` | `30` | 乙 | 未套用 |
| `WExplorer` | `listItemIconSize` | `22` | 乙 | 未套用:圖示尺寸,另交給 slot |
| `WExplorer` | `btnDisplayTreeIconSize` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WExplorer` | `pathSepIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WExplorer` | `dgTextDisabledPaddingLeft` | `15` | 乙 | 未套用:轉傳至 `WTree.dgTextDisabledPaddingLeft` |
| `WExplorer` | `dgPreviewOpacity` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewOpacity` 換算 |
| `WExplorer` | `dgPreviewDisabledOpacity` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewDisabledOpacity` 換算 |
| `WExplorer` | `dgPreviewBorderWidth` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewBorderWidth` 換算 |
| `WExplorer` | `operatePanelWidth` | `170` | 乙 | 未套用:轉傳至 `WTree.operatePanelWidth` |
| `WExplorer` | `operatePanelHeight` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.operatePanelHeight` 換算 |
| `WExplorer` | `operateItemHeight` | `42` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.operateItemHeight` 換算 |
| `WExplorer` | `operateItemIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.operateItemIconSize` |
| `WExplorer` | `editorRenameCancelBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.editorRenameCancelBtnIconSize` |
| `WExplorer` | `editorRenameSaveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.editorRenameSaveBtnIconSize` |
| `WGroupBaggage` | `connLineZoneWidth` | `120` | 甲 | 已套用(前輪或原有):無效者取 `120` |
| `WGroupBaggage` | `connLineWidth` | `1` | 乙 | 未套用 |
| `WGroupBaggage` | `tagDistBetweenTopAndBaseline` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WGroupBaggage` | `tagBorderRadius` | `4` | 乙 | 未套用 |
| `WGroupBaggage` | `tagBorderWidth` | `1` | 乙 | 未套用 |
| `WGroupBaggage` | `contentShiftTopFromBaseline` | `11` | 甲 | 已套用(本輪):無效者取 `11` |
| `WGroupBaggage` | `contentBorderRadius` | `4` | 乙 | 未套用 |
| `WGroupBaggage` | `contentBorderWidth` | `1` | 乙 | 未套用 |
| `WGroupChipCheck` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WGroupChipCheck` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WGroupChipCheck` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonChip.tooltipBorderRadius` |
| `WGroupChipCheck` | `shiftLeft` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WGroupChipCheck` | `shiftRight` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WGroupChipCheck` | `groupShift` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WGroupChipRadio` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WGroupChipCheck.iconSize` |
| `WGroupChipRadio` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WGroupChipCheck.borderRadius` |
| `WGroupChipRadio` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupChipCheck.tooltipBorderRadius` |
| `WGroupChipRadio` | `shiftLeft` | `0` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.shiftLeft` 換算 |
| `WGroupChipRadio` | `shiftRight` | `0` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.shiftRight` 換算 |
| `WGroupChipRadio` | `groupShift` | `5` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.groupShift` 換算 |
| `WGroupIconCheck` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonCircle.iconSize` |
| `WGroupIconCheck` | `borderWidth` | `0` | 乙 | 未套用:轉傳至 `WButtonCircle.borderWidth` |
| `WGroupIconCheck` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonCircle.borderRadius` |
| `WGroupIconCheck` | `seplineWidth` | `1` | 乙 | 未套用 |
| `WGroupIconCheck` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonCircle.tooltipBorderRadius` |
| `WGroupIconRadio` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WGroupIconCheck.iconSize` |
| `WGroupIconRadio` | `borderWidth` | `0` | 乙 | 未套用:轉傳至 `WGroupIconCheck.borderWidth` |
| `WGroupIconRadio` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupIconCheck.borderRadius` |
| `WGroupIconRadio` | `seplineWidth` | `1` | 乙 | 未套用:轉傳至 `WGroupIconCheck.seplineWidth` |
| `WGroupIconRadio` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupIconCheck.tooltipBorderRadius` |
| `WGroupTags` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WGroupTags` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WGroupTags` | `shiftLeft` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WButtonChip.shiftLeft` 換算 |
| `WGroupTags` | `shiftRight` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WButtonChip.shiftRight` 換算 |
| `WGroupTags` | `inputTextWidth` | `150` | 乙 | 未套用 |
| `WIcon` | `sizeOriginal` | `24` | 乙 | 未套用 |
| `WIcon` | `size` | `24` | 乙 | 未套用 |
| `WIcon` | `timeTransition` | `0.15` | 乙 | 未套用 |
| `WIconLoading` | `size` | `48` | 乙 | 未套用 |
| `WImageCascading` | `imageWidth` | `300` | 甲 | 已套用(前輪或原有):無效者取 `300` |
| `WImageCascading` | `imageWidthSoft` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageCascading` | `colNum` | `null` | 甲 | 已套用(本輪):以 `numOr` 換算後以 `ispint` 檢查,無效者依寬度自動計算 |
| `WImageCascading` | `space` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WImageCascading` | `numParallel` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WImageLazy` | `width` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `height` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `ratio` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `delay` | `300` | 甲 | 已套用(前輪或原有):無效者取 `300` |
| `WImageLazy` | `numRetryMax` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WInputCheckbox` | `inputSize` | `16` | 甲 | 已套用(本輪):無效者取 `16` |
| `WInputCheckbox` | `inputShiftTop` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WInputRadio` | `inputSize` | `16` | 甲 | 已套用(本輪):轉傳,由 `WInputCheckbox.inputSize` 換算 |
| `WInputRadio` | `inputShiftTop` | `0` | 甲 | 已套用(本輪):轉傳,由 `WInputCheckbox.inputShiftTop` 換算 |
| `WJsonView` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.viewHeightMax` 換算 |
| `WJsonView` | `defaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.defaultDisplayLevel` 換算 |
| `WJsonView` | `indent` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.indent` 換算 |
| `WJsonView` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WJsonView` | `defItemHeight` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WJsonView` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.itemsPreload` 換算 |
| `WLevelGrade` | `value` | `null` | 甲 | 已套用(前輪或原有):以 `isenum` 檢查,無效者不標示 |
| `WLevelGrade` | `spaceForGrade` | `5` | 乙 | 未套用 |
| `WLevelGrade` | `spaceForText` | `5` | 乙 | 未套用 |
| `WLevelGrade` | `tickDig` | `null` | 甲 | 已套用(本輪):以 `numOr` 換算後以 `isp0int` 檢查,無效者照原值顯示 |
| `WLevelGrade` | `gradeSize` | `18` | 乙 | 未套用 |
| `WLevelGrade` | `arrowSize` | `10` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListCheck` | `spaceBetweenCheckboxAndContent` | `8` | 乙 | 未套用 |
| `WListCheck` | `itemIconSize` | `18` | 乙 | 未套用:轉傳至 `WListVertical.itemIconSize` |
| `WListCheck` | `itemCheckIconIconSize` | `18` | 乙 | 未套用:轉傳至 `WCheckbox.iconSize` |
| `WListCheck` | `queryBorderRadius` | `30` | 乙 | 未套用:轉傳至 `WText.borderRadius` |
| `WListCheck` | `queryIconSize` | `18` | 乙 | 未套用:轉傳至 `WText.leftIconSize` |
| `WListCheck` | `queryIconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WText.iconShiftOuter` |
| `WListCheck` | `queryIconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WText.iconShiftInner` |
| `WListCheck` | `queryBottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidth` |
| `WListCheck` | `queryBottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidthHover` |
| `WListCheck` | `queryBottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidthFocus` |
| `WListCheck` | `queryHeight` | `28` | 乙 | 已套用(前輪):轉傳至 `WText.height` |
| `WListCheck` | `querySepLineWidth` | `1` | 乙 | 未套用 |
| `WListExpand` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListExpandItem.iconSize` |
| `WListExpand` | `itemExpansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WListExpandItem.expansionIconSize` |
| `WListExpandItem` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListExpandItem` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListHorizontal` | `space` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WListHorizontal` | `itemBorderRadius` | `0` | 乙 | 未套用:轉傳至 `WListItem.borderRadius` |
| `WListHorizontal` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListItem.iconSize` |
| `WListHorizontal` | `borderBottomSize` | `2` | 乙 | 未套用 |
| `WListItem` | `borderRadius` | `0` | 乙 | 未套用 |
| `WListItem` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListRadio` | `spaceBetweenCheckboxAndContent` | `8` | 乙 | 未套用:轉傳至 `WListCheck.spaceBetweenCheckboxAndContent` |
| `WListRadio` | `itemIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.itemIconSize` |
| `WListRadio` | `itemCheckIconIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.itemCheckIconIconSize` |
| `WListRadio` | `queryBorderRadius` | `30` | 乙 | 未套用:轉傳至 `WListCheck.queryBorderRadius` |
| `WListRadio` | `queryIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.queryIconSize` |
| `WListRadio` | `queryIconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WListCheck.queryIconShiftOuter` |
| `WListRadio` | `queryIconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WListCheck.queryIconShiftInner` |
| `WListRadio` | `queryBottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidth` |
| `WListRadio` | `queryBottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidthHover` |
| `WListRadio` | `queryBottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidthFocus` |
| `WListRadio` | `queryHeight` | `28` | 乙 | 已套用(前輪):轉傳至 `WListCheck.queryHeight` |
| `WListRadio` | `querySepLineWidth` | `1` | 乙 | 未套用:轉傳至 `WListCheck.querySepLineWidth` |
| `WListVertical` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListItem.iconSize` |
| `WPanelAvatar` | `avatarOuterPadding` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WPanelAvatar` | `avatarInnerPadding` | `15` | 乙 | 未套用 |
| `WPanelAvatar` | `avatarIconSize` | `60` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WPanelAvatar` | `avatarBorderWidth` | `1` | 乙 | 未套用 |
| `WPanelAvatar` | `avatarBorderRadius` | `10` | 乙 | 未套用 |
| `WPanelAvatar` | `shiftVFromAvaterCenter` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPanelAvatar` | `spaceHBetweenAvatarAndHeader` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPanelAvatar` | `spaceVBetweenHeaderAndContent` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelAvatar` | `headerPadding` | `15` | 乙 | 未套用 |
| `WPanelAvatar` | `sepLineWidth` | `1` | 乙 | 未套用 |
| `WPanelAvatar` | `contentBorderRadius` | `3` | 乙 | 未套用 |
| `WPanelBulge` | `headerBorderRadius` | `0` | 乙 | 未套用 |
| `WPanelBulge` | `contentBorderRadius` | `0` | 乙 | 未套用 |
| `WPanelBulge` | `contentPadding` | `0` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelDivideHorizontal` | `ratio` | `0.5` | 甲 | 已套用(前輪或原有):無效者取 `0.5` |
| `WPanelDivideHorizontal` | `ratioMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontal` | `ratioMax` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontal` | `leftWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `leftWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `rightWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `rightWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideHorizontal` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideHorizontalTriple` | `ratio1` | `1 / 3` | 甲 | 已套用(前輪或原有):無效者取 `1 / 3` |
| `WPanelDivideHorizontalTriple` | `ratio2` | `2 / 3` | 甲 | 已套用(前輪或原有):無效者取 `2 / 3` |
| `WPanelDivideHorizontalTriple` | `ratio1Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontalTriple` | `ratio1Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontalTriple` | `ratio2Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontalTriple` | `ratio2Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontalTriple` | `sectionWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `sectionWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `leftWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `leftWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `centerWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `centerWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `rightWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `rightWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideHorizontalTriple` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideMulti` | `cols` | `1` | 甲 | 已套用(本輪):由 `toCount` 以 `numOr` 換算,無效者為 1;非數字者依 R-PD-COUNT 整個佈局回退 1:1 並提示 |
| `WPanelDivideMulti` | `rows` | `1` | 甲 | 已套用(本輪):同 `cols` |
| `WPanelDivideMulti` | `sectionWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideMulti` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideMulti` | `toolbarHeight` | `36` | 乙 | 未套用 |
| `WPanelDivideMulti` | `toolbarSpace` | `10` | 乙 | 未套用 |
| `WPanelDivideVertical` | `ratio` | `0.5` | 甲 | 已套用(前輪或原有):無效者取 `0.5` |
| `WPanelDivideVertical` | `ratioMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVertical` | `ratioMax` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVertical` | `topHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `topHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `bottomHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `bottomHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideVertical` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideVerticalTriple` | `ratio1` | `1 / 3` | 甲 | 已套用(前輪或原有):無效者取 `1 / 3` |
| `WPanelDivideVerticalTriple` | `ratio2` | `2 / 3` | 甲 | 已套用(前輪或原有):無效者取 `2 / 3` |
| `WPanelDivideVerticalTriple` | `ratio1Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVerticalTriple` | `ratio1Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVerticalTriple` | `ratio2Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVerticalTriple` | `ratio2Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVerticalTriple` | `sectionHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `sectionHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `topHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `topHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `centerHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `centerHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `bottomHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `bottomHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideVerticalTriple` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelLabelItem` | `labelWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelLabelItem` | `labelHeight` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelLabelItem` | `labelShiftTop` | `0` | 乙 | 未套用 |
| `WPanelLabelItem` | `space` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScale` | `scale` | `1` | 乙 | 未套用 |
| `WPanelScrolly` | `scrollTop` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPanelScrollyCore.scrollTop` 換算 |
| `WPanelScrolly` | `scrollLeft` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPanelScrollyCore.scrollLeft` 換算 |
| `WPanelScrolly` | `barOpacity` | `0.6` | 乙 | 未套用:轉傳至 `WPanelScrollyCore.barOpacity` |
| `WPanelScrolly` | `barOpacityHover` | `1` | 乙 | 未套用:轉傳至 `WPanelScrollyCore.barOpacityHover` |
| `WPanelScrollyCore` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `400` |
| `WPanelScrollyCore` | `scrollTop` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScrollyCore` | `scrollLeft` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScrollyCore` | `barOpacity` | `0.6` | 乙 | 未套用:透明度 |
| `WPanelScrollyCore` | `barOpacityHover` | `1` | 乙 | 未套用:透明度 |
| `WPanelStripe` | `padding` | `20` | 乙 | 未套用 |
| `WPanelStripe` | `borderRadius` | `5` | 乙 | 未套用 |
| `WPickSurface` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WPickSurface` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPickSurface` | `cursorSize` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WPickSurface` | `locLeft` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPickSurface` | `locTop` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPopup` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):無效者取 `2000` |
| `WPopup` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTooltip.minWidth` |
| `WPopup` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTooltip.maxWidth` |
| `WPopup` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTooltip.placementDistX` 換算 |
| `WPopup` | `placementDistY` | `5` | 甲 | 已套用(本輪):轉傳,由 `WTooltip.placementDistY` 換算 |
| `WPopup` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WPopup` | `transitionTime` | `200` | 甲 | 已套用(前輪或原有):無效者取 `200` |
| `WPopup` | `triggerTabindex` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WTooltip.triggerTabindex` 換算 |
| `WPopupEditText` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WPopupEditText` | `contentIconSize` | `28` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WPopupEditText` | `saveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WPopupEditText` | `minWidthForValue` | `30` | 乙 | 未套用 |
| `WPopupEditText` | `minWidthForPopup` | `300` | 乙 | 未套用 |
| `WPopupEditText` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WProgressBar` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WProgressBar` | `decimal` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WProgressBar` | `height` | `4` | 乙 | 未套用 |
| `WProgressBar` | `borderRadius` | `5` | 乙 | 未套用 |
| `WProgressBar` | `iconSize` | `20` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WProgressBar` | `continuousIncrease` | `12` | 甲 | 已套用(前輪或原有):無效者取 `12` |
| `WProgressBar` | `continuousPeriod` | `100` | 甲 | 已套用(前輪或原有):無效者取 `100` |
| `WProgressCircle` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WProgressCircle` | `size` | `120` | 甲 | 已套用(本輪):無效者取 `120` |
| `WProgressCircle` | `width` | `6` | 甲 | 已套用(本輪):無效者取 `6` |
| `WProgressCircle` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WSegmentsVertical` | `width` | `230` | 甲 | 已套用(本輪):無效者取 `230` |
| `WSegmentsVertical` | `height` | `600` | 甲 | 已套用(本輪):無效者取 `600` |
| `WSegmentsVertical` | `valueMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `min(vo.vsve` |
| `WSegmentsVertical` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `max(vo.vsve` |
| `WSegmentsVertical` | `titleShift` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WSegmentsVertical` | `tickSize` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WSegmentsVertical` | `segmentSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WSegmentsVertical` | `textTriangularSize` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WSegmentsVertical` | `textTriangularRatio` | `1.5` | 甲 | 已套用(本輪):無效者取 `1.5` |
| `WSegmentsVertical` | `textShift` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WSegmentsVertical` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WShellBottomLine` | `borderWidth` | `1` | 乙 | 未套用:框線寬 |
| `WShellBottomLine` | `borderWidthHover` | `1` | 乙 | 未套用:框線寬 |
| `WShellBottomLine` | `borderWidthFocus` | `2` | 乙 | 未套用 |
| `WShellEllipse` | `borderWidth` | `1` | 乙 | 未套用 |
| `WShellEllipse` | `borderRadius` | `30` | 乙 | 未套用:圓角 |
| `WShellEllipse` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WShellEllipse` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WShellEllipse` | `iconShiftOuter` | `-10` | 乙 | 未套用 |
| `WShellEllipse` | `iconShiftInner` | `5` | 乙 | 未套用 |
| `WShellEllipse` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WSlider` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WSlider` | `valueMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WSlider` | `valueMax` | `100` | 甲 | 已套用(前輪或原有):無效者取 `100` |
| `WSlider` | `valueStep` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WSlider` | `valueDecimal` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WSlider` | `progBorderRadius` | `5` | 乙 | 未套用 |
| `WSlider` | `progHeight` | `4` | 甲 | 已套用(本輪):無效者取 `4` |
| `WSlider` | `sliderSize` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WSlider` | `cmpZIndex` | `3000` | 乙 | 未套用 |
| `WSlider` | `tooltipPlacementDist` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WSlider` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WSwitch` | `switchSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WText` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WText` | `value` | (必填) | 不適用 | 顯示或輸入之內容 |
| `WText` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WText` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WText` | `iconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WText` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WText` | `bottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidth` |
| `WText` | `bottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthHover` |
| `WText` | `bottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthFocus` |
| `WText` | `height` | `28` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextarea` | `borderRadius` | `4` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextarea` | `value` | (必填) | 不適用 | 顯示或輸入之內容 |
| `WTextarea` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextarea` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextarea` | `iconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextarea` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextarea` | `bottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidth` |
| `WTextarea` | `bottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthHover` |
| `WTextarea` | `bottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthFocus` |
| `WTextarea` | `height` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextareaCore.height` |
| `WTextareaCore` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WTextareaCore` | `height` | `''` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTextCore` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WTextCore` | `height` | `''` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTextInt` | `width` | `70` | 乙 | 未套用:轉傳至 `WTextIntCore.width` |
| `WTextInt` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextInt` | `value` | `0` | 不適用 | 輸入框之內容 |
| `WTextInt` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTextIntCore.valueMax` 換算 |
| `WTextInt` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextInt` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextInt` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextInt` | `buttonIconSize` | `24` | 乙 | 未套用:轉傳至 `WTextIntCore.buttonIconSize` |
| `WTextIntCore` | `width` | `70` | 乙 | 未套用:寬度 |
| `WTextIntCore` | `value` | `0` | 不適用 | 輸入框之內容 |
| `WTextIntCore` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WTextIntCore` | `buttonIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextIntCore` | `height` | `28` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextSelect` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextSelect` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSelect` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextSelect` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextSelect` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextSelect` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextSelect` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTextSelect` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.placementDistX` 換算 |
| `WTextSelect` | `maxHeight` | `200` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.maxHeight` 換算 |
| `WTextSelect` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.minWidth` |
| `WTextSelect` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.maxWidth` |
| `WTextSelect` | `defItemHeight` | `43` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.defItemHeight` 換算 |
| `WTextSuggest` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextSuggest` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSuggest` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextSuggest` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextSuggest` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextSuggest` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextSuggest` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTextSuggest` | `maxHeight` | `200` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.maxHeight` 換算 |
| `WTextSuggest` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.minWidth` |
| `WTextSuggest` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.maxWidth` |
| `WTextSuggest` | `defItemHeight` | `43` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.defItemHeight` 換算 |
| `WTextSuggestCore` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSuggestCore` | `height` | `''` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextSuggestCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WTextSuggestCore` | `maxHeight` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WTextSuggestCore` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WPopup.minWidth` |
| `WTextSuggestCore` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WPopup.maxWidth` |
| `WTextSuggestCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistX` 換算 |
| `WTextSuggestCore` | `placementDistY` | `5` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistY` 換算 |
| `WTextSuggestCore` | `defItemHeight` | `43` | 甲 | 已套用(本輪):無效者取 `43` |
| `WTimeday` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeday` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeday` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeday` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeday` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimeday` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistY` 換算 |
| `WTimedayCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistX` 換算 |
| `WTimedayCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WTimedayRange` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimedayRange` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimedayRange` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimedayRange` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimedayRange` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayRangeCore.placementDistX` 換算 |
| `WTimedayRange` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayRangeCore.placementDistY` 換算 |
| `WTimedayRangeCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimedayRangeCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistY` 換算 |
| `WTimeminute` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeminute` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMin` 換算 |
| `WTimeminute` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMax` 換算 |
| `WTimeminute` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.minuteInter` 換算 |
| `WTimeminute` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeminute` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeminute` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeminute` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteCore.expansionIconSize` |
| `WTimeminute` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistX` 換算 |
| `WTimeminute` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistY` 換算 |
| `WTimeminuteCore` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):無效者取 `8` |
| `WTimeminuteCore` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):無效者取 `18` |
| `WTimeminuteCore` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):無效者取 `15` |
| `WTimeminuteCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTimeminuteCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimeminuteCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WTimeminuteRange` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeminuteRange` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.hourMin` 換算 |
| `WTimeminuteRange` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.hourMax` 換算 |
| `WTimeminuteRange` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.minuteInter` 換算 |
| `WTimeminuteRange` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeminuteRange` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeminuteRange` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeminuteRange` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteRangeCore.expansionIconSize` |
| `WTimeminuteRange` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteRangeCore.placementDistX` 換算 |
| `WTimeminuteRange` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteRangeCore.placementDistY` 換算 |
| `WTimeminuteRangeCore` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMin` 換算 |
| `WTimeminuteRangeCore` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMax` 換算 |
| `WTimeminuteRangeCore` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.minuteInter` 換算 |
| `WTimeminuteRangeCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteCore.expansionIconSize` |
| `WTimeminuteRangeCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistX` 換算 |
| `WTimeminuteRangeCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistY` 換算 |
| `WTooltip` | `cmpZIndex` | `3000` | 甲 | 已套用(本輪):無效者取 `3000` |
| `WTooltip` | `minWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `maxWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `placementDistX` | `0` | 甲 | 已套用(本輪):於 `buildPopper` 以 `numOr` 換算,無效者為 0 |
| `WTooltip` | `placementDistY` | `5` | 甲 | 已套用(本輪):於 `buildPopper` 以 `numOr` 換算,無效者為 5 |
| `WTooltip` | `borderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `transitionTime` | `200` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTooltip` | `triggerTabindex` | `0` | 甲 | 已套用(前輪或原有):以 `Number.isInteger` 檢查,`null` 為不帶,其餘非整數者視同 0 |
| `WTooltip` | `touchLongPressTime` | `700` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTooltip` | `touchHideTime` | `1500` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTree` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WTree` | `defaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):以 `numOr` 換算,無效者全部展開 |
| `WTree` | `indent` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WTree` | `defItemHeight` | `34` | 甲 | 已套用(本輪):無效者取 `34` |
| `WTree` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):轉傳,由 `WDynamicList.itemsPreload` 換算 |
| `WTree` | `dgTextDisabledPaddingLeft` | `15` | 乙 | 未套用 |
| `WTree` | `dgPreviewOpacity` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `dgPreviewDisabledOpacity` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `dgPreviewBorderWidth` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WTree` | `operatePanelWidth` | `150` | 乙 | 未套用 |
| `WTree` | `operatePanelHeight` | `null` | 甲 | 已套用(前輪或原有):無效者取 `''` |
| `WTree` | `operateBtnIconSize` | `22` | 甲 | 已套用(本輪):無效者取 `22` |
| `WTree` | `operateItemHeight` | `42` | 甲 | 已套用(前輪或原有):無效者取 `42` |
| `WTree` | `operateItemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListVertical.itemIconSize` |
| `WTree` | `editorRenameCancelBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WTree` | `editorRenameSaveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WTree` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WTreeIconCheckbox` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WTreeIconToggle` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |

### 23.7 `WTree.setData` 與 `WJsonView` 之列號寬(2026-12-27;晚於 2.5.121)

| 規則 | 內容 | 測試 |
|---|---|---|
| R-TREE-SETDATA | `WTree.setData` 回傳 promise,完成時列資料已備妥;資料無效、轉換失敗(保留前次資料,`rulebook_async.md` R-LW-FAIL)或被較晚之設定取代者亦完成,不拒絕 | `unit-invalidProps`〈WTree.setData與WJsonView之列號寬〉 |
| R-JSON-LINENO | `WJsonView` 之列號寬依實際列數之位數:`(位數 + 0.5) × 8` px(9 列以內 12,99 列以內 20,999 列以內 28,其上類推),於列資料備妥後計算;空資料不顯示任何列 | 同上 |

## 二十四、拾取面 `WPickSurface` 之定值(2026-12-26;晚於 2.5.121)

| 規則 | 內容 | 測試 |
|---|---|---|
| R-PICK-RELEASE | 正常放開(`reason` 為 `up`)且放開處與最後一次 `pick` 之視窗座標相差 1px 以上者,於 `pick-end` 之前以放開處補發一次 `pick`;取消、接手、移出視窗後才得知已放開者,其座標不可信,不補發。以視窗座標比較,不以換算後之位置:版面因 `pick` 而移動者,原地放開不得改值 | `e2e-multiPointer`〈WPickSurface〉 |
| R-PICK-AXIS | 只比較追蹤之維度:`axis` 為 `x` 者只有垂直位移時不補發 | `e2e-multiPointer`〈WPickSurface〉 |

| R-SLD-RELEASE | `WSlider` 同 R-PICK-RELEASE:正常放開且放開處與最後一次收到之橫向位置相差 1px 以上者,以放開處定值;按於把手者按下不改值,原地放開亦不改值 | `e2e-multiPointer`〈WSlider〉 |
| R-PICK-EDITABLE | 拖曳途中轉為不可編輯(`editable`、`draggable`、`dragDrawerWidth` 為 `false`)者,其後之移動與放開皆不再改值,仍照常收尾(`WPickSurface` 照發 `pick-end`,`WSlider` 收起提示),轉回可編輯後可再拖曳。`canPress` 只於按下時判定,移動之處理函數須自行再判 | `e2e-multiPointer`〈拖曳途中轉為〉 |

成因:指標移到「因此次移動而被移除之元素」上時,瀏覽器不送達該次 `pointermove`(最常見者為外包之提示窗),值停在前一點。

以相同方式拖曳(`domDragPointer`)之元件盤點:`WPickSurface` 原未判定,已補;`WSlider`、`WPanelDivideMulti`、`WDrawer` 之移動處理原已判定,以真瀏覽器案守住(`WSlider` 另補:提示窗隨之隱藏時一併釋放其定位器);`WPanelDivideHorizontal`、`WPanelDivideVertical` 與兩個 `Triple` 沒有關閉拖曳之屬性,不適用。

## 二十五、尺寸事件之處理(2026-12-26;晚於 2.5.121)

`v-domresize` 之事件於量得後另以計時器送達。待送期間尺寸又變、而於下一幀偵測之前改回所報之值時,偵測器視為未變,不再發事件;處理時讀當下尺寸者即停在中間之值。

| 規則 | 內容 | 測試 |
|---|---|---|
| R-SIZE-REPORTED | 只需被監聽元素自身之一個尺寸者,取事件所報之 `msg.snew`,不讀當下者:`WTextSelect`、`WTextSuggest` 之高(彈窗與元件之間距)、`WImageCascading` 之寬(圖片寬與欄數) | `e2e-resizeRace` |
| R-SIZE-PAIR | 須同時比較兩個受監聽元素之尺寸者(`WGroupChipScrollCore` 之按鈕列寬與面板寬),兩者皆取當下者,不混用不同時點之值;與任一所報者不同時,於下一幀繪製後再判斷一次,重複排定者只有最後一次有效,已銷毀者不動作 | `e2e-resizeRace`、`unit-groupChipScroll` |
| (`WDrawer`) | 判定須以當下寬度為準,見規則帳本二十一 R-DA-9 | `e2e-drawerAutoSwitch` |

改前四個元件皆有此缺口(`e2e-resizeRace` 對改前版 10 案皆紅):圖片寬停在 142px(應為 292px);按鈕列放不下而捲軸之位置未讓出,或放得下而仍讓出;彈窗蓋住元件 20px。

盤點:`src/components` 內 `@domresize` 37 處、24 個元件。

| 處理方式 | 元件 |
|---|---|
| 只取事件所報者 | `WDialog`(面板、內容)、`WExplorer`、`WListCheck`、`WPanelAvatar`、`WPanelBulge`、`WPanelDivideHorizontal`、`WPanelDivideVertical`、兩個 `Triple`、`WPanelDivideMulti`、`WPanelScrolly`、`WSlider`(面板)、`WTextSelect`、`WTextSuggest`、`WImageCascading` |
| 讀當下者並再量 | `WDrawer`、`WGroupChipScrollCore` |
| 另讀其他元素或當下之尺寸,未再量,**未實測** | `WBadge`、`WColorSelect`(`adjustMaxHeight`)、`WDialog`(頁首、頁尾)、`WListExpand`、`WListExpandItem`、`WListHorizontal`、`WListVertical`、`WPanelScale`、`WPanelScrollyCore`、`WTextareaCore`、`WSlider`(提示位置)、`WTooltip`(彈窗位置) |

最末一類是否有可見之影響待查(回饋 #77)。

已知限制:`WGroupChipScrollCore` 之尺寸若於相鄰兩幀內往返兩次(再量之後、於同一幀內又改變並改回),捲軸之預留 8px 停在舊值,至下一次尺寸改變即恢復。
