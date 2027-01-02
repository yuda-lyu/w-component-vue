# 規則帳本:圖片與選單清單、屬性之數值讀取、拾取面

本檔為 `WImageCascading` 之載入與排列、清單元件於過濾後之索引、全套件「以組件屬性為來源之數值」之讀取方式與站點表、拾取面 `WPickSurface` 之定值。索引見 `rulebook.md`。

本檔於 2026-12-30 續拆為 `rulebook_props.md`(本檔)、`rulebook_props_table_a.md`、`rulebook_props_table_b.md`(只搬移,標題與內容不變);各條所在之檔見 `rulebook.md` 之索引,或以條號 Grep 本資料夾.

## 二十二、圖片清單與選單清單(2026-12-26;晚於 2.5.121)

### 22.1 圖片清單 `WImageCascading`

| 規則 | 內容 | 測試 |
|---|---|---|
| R-IMC-RELOAD | 以 `images` 之內容(載入當下之複本)比對:內容改變(換陣列、就地增減或改寫)者重新載入並排列;內容不變而換參照者不重新請求。載入中又改變者,前一次尚在下載者解除事件、尚未開始者不再開始,其後到達之結果一律不採用。作廢於改變後之該次重繪即生效,不等重新載入之延時(晚於 2.5.127;原於延時約 0.3 秒內仍會送出舊圖片之 `error`);已載入完畢而於延時內改回原內容者不重新請求 | `e2e-imageCascading`〈images改變〉、`unit-imageError`〈作廢之載入與於處理函數內操作〉 |
| R-IMC-SETTLE | 成功與失敗皆計入完成。完成後改變寬度只重排已載入者,不重新請求;載入期間改變寬度者,已下載者以同一元素重新量測,不重新請求 | `e2e-imageCascading`〈載入失敗與改變寬度〉 |
| R-IMC-DESTROY | 銷毀時取消待執行之刷新、作廢載入中者並移除其隱藏容器。前一張剛完成而佇列尚未續行時作廢(銷毀或換圖)者,佇列仍會執行下一張,故每張於開始下載前再判一次是否已作廢 | `e2e-imageCascading`〈銷毀〉、〈images改變〉 |

單一擁有者:`startLoad`(唯一發出載入者)、`arrangeImages`(唯一排列者)、`cancelLoad`。載入紀錄 `___load___` 不宣告於 `data`,為非響應式。

### 22.2 過濾後之索引不得用於原陣列

| 規則 | 內容 | 測試 |
|---|---|---|
| R-LST-REALIND | 元件以過濾、分組或捲動切片後之清單繪製者,原陣列之索引一律隨包裝物件帶出(`WListCheck` 之 `kitemOri`),或以項目之鍵查找;不得以繪製清單之序號取原陣列,亦不得以內容反查(內容重複者恆得第一筆)。點擊事件之第二個參數同此,一律為 `items` 內之序號:`WListCheck`、`WListRadio`、`WListVertical`(`useItemsInd`;晚於 2.5.129,改前為過濾後之序號)、`WTextSuggestCore`、`WTextSuggest`、`WTextSelect`(`WDynamicList` 過濾時只改各列之顯示與否,序號恆取自全部列)。`WListVertical` 插槽之 `kitem` 為繪製清單之序號 | `e2e-listCheckQuery`、`e2e-listClickIndex`、`unit-invalidNumber`(刻度) |
| R-LST-SAME | `WListCheck`、`WListRadio` 之勾選以項目內容為準:內容完全相同之項目視為同一項,單選與多選皆各筆一併顯示勾選,多選時再點任一筆即各筆一併取消;`input` 只含該內容一次,只有 `click` 之 `kitem` 分得出所點者。勾選之記錄一律以內容相同之第一筆代表(`itemsIndex`,由 `createEqualIndex` 建立;各列之第一筆由包裝物件之 `kitemFirst` 帶出),顯示(`getCheck`)、切換(`clickItem`)與 `input` 皆只認該筆 | `e2e-listCheckQuery`〈內容重複〉、`unit-itemInputs` |
| R-LST-QUERY | 關鍵字過濾逐項判斷:物件取 `queryKeysPickForObjItem` 所指各鍵(預設 `text`),其餘(字串、數字字串)取項目本身;字串與物件可混用。混用時之顯示文字仍由首項是否為物件決定(原有行為) | `e2e-listCheckQuery`〈可過濾〉 |

盤點(2026-12-26,`src/components` 全部清單類元件):

| 站點 | 繪製所用之清單 | 結論 |
|---|---|---|
| `WListCheck.vue` `clickItem`(`WListRadio` 轉傳) | `WDynamicList` 過濾後之列 | 有缺陷,已修:`click` 之 `item` 為所點者,`kitem` 為 `items` 內之序號,由包裝物件帶出 |
| `WSegmentsVertical.vue` 相接刻度 | 以 `groupBy` 分組後之鍵 | 同型(鍵一律為字串),已修:取組內第一筆之原值,傳入格式函數者維持原型別 |
| `WListVertical.vue` | 過濾後之列 | 事件所帶之項目正確;事件之第二個參數原為繪製清單之序號,2027-01-01 改為 `items` 內之序號(晚於 2.5.129) |
| `WTextSuggestCore.vue` | `WDynamicList` 之全部列,過濾只改顯示與否 | 不適用:事件之第二個參數本為 `items` 內之序號(2027-01-01 以真瀏覽器驗得;前次盤點記為過濾後之序號,有誤) |
| `WListExpand.vue` | `items` 本身 | 不適用:無過濾 |
| `WTree.vue`、`WJsonView.vue` | 過濾後之列 | 不適用:以節點之鍵查找 |

## 二十三、屬性之數值讀取:站點表(2026-12-26;晚於 2.5.121)

本節之 §23.6 全部數值屬性之分類 已分冊,所在之檔見 `rulebook.md` 之索引.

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
- 乙類未套用者 190 個(23.6 標「未套用」者):無效值時該項樣式不生效(無效值寫入樣式後由瀏覽器略去),不等於宣告預設;使用端須給數字或數字字串。2026-12-28 cv1672 以 `WListCheck` 之 11 個屬性試作「由宣告自動產生已換算之計算屬性」並量測:打包後大小 +0.04%,掛載 500 個 +12.81%(2,244.7 → 2,532.3 毫秒;15 輪中 13 輪較慢),更新一次 +8.39%(1,035.5 → 1,122.4 毫秒;15 輪中 10 輪較慢),兩項耗時皆逾事先所定之 5% 上限(各 15 次之中位數,交錯執行),故不套用。同一份打包檔自比亦差 6%,當時之量測只能確定掛載變慢,更新是否變慢未能確定。另一設計(轉傳而上下層預設相同者由下層換算,全套件 90 個計算屬性)於同一元件為大小 +0.25%、掛載 +4.76%、更新 +3.87%,只作參考,未據以套用。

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

## 二十五、尺寸事件之處理(2026-12-26;晚於 2.5.121;2027-01-01 增 R-SIZE-RECHECK,晚於 2.5.129)

`v-domresize` 之事件於量得後另以計時器送達。待送期間尺寸又變、而於下一幀偵測之前改回所報之值時,偵測器視為未變,不再發事件;處理時讀當下尺寸者即停在中間之值。

| 規則 | 內容 | 測試 |
|---|---|---|
| R-SIZE-REPORTED | 只需被監聽元素自身之一個尺寸者,取事件所報之 `msg.snew`,不讀當下者:`WTextSelect`、`WTextSuggest` 之高(彈窗與元件之間距)、`WImageCascading` 之寬(圖片寬與欄數) | `e2e-resizeRace` |
| R-SIZE-PAIR | 須同時比較兩個受監聽元素之尺寸者(`WGroupChipScrollCore` 之按鈕列寬與面板寬),兩者皆取當下者,不混用不同時點之值;與任一所報者不同時,於下一幀繪製後再判斷一次,重複排定者只有最後一次有效,已銷毀者不動作 | `e2e-resizeRace`、`unit-groupChipScroll` |
| R-SIZE-RECHECK | 處理時另讀其他元素,或讀當下之尺寸者,於處理後呼叫 `src/js/recheckResize.mjs`(單一擁有者):送達時元素當下之尺寸與事件所報者不同,即於其恢復為所報者後再處理一次;仍在改變者逐幀再看,與前一次所見相同即停(由偵測器之下一個事件處理)。同一處理點有較新之事件,或元件已銷毀者,先前排定者作廢。再處理之函數須可重複執行;不得因此多送出事件(`buildPopper` 只再定位,不再送出 `resize`;`WDialog` 之 `resize` 只於所報之尺寸與前次不同時送出) | `e2e-resizeRace`、`unit-recheckResize` |
| (`WDrawer`) | 判定須以當下寬度為準,見規則帳本二十一 R-DA-9 | `e2e-drawerAutoSwitch` |

改前四個元件皆有此缺口(`e2e-resizeRace` 對改前版 10 案皆紅):圖片寬停在 142px(應為 292px);按鈕列放不下而捲軸之位置未讓出,或放得下而仍讓出;彈窗蓋住元件 20px。

其餘 12 個元件逐一實測(2027-01-01,晚於 2.5.129,回饋 #77),皆有可見之影響,已改為 R-SIZE-RECHECK。「隨即改回」與「於下一幀偵測前改回」兩種時序之讀值,無註明者兩種相同:

| 元件 | 讀值 | 應為 | 改前 |
|---|---|---|---|
| `WBadge` | 為徽章預留後之寬 | 115 | 74 |
| `WColorSelect` | 放不下時之彈窗高(視窗高 700) | 645 | 792,超出視窗而不可捲 |
| `WDialog`(頁首) | 最右側按鈕超出彈窗右緣 | −12 | 188,按不到 |
| `WDialog`(頁尾) | 頁尾超出彈窗底 | 0 | 46,被裁 |
| `WListExpand`、`WListVertical` | 頁首與清單區之總高 | 300 | 447 |
| `WListExpandItem` | 展開區之高 | 160 | 40 |
| `WListHorizontal` | 底線之寬 | 102 | 55 |
| `WPanelScale` | 外框之寬 | 100 | 30 |
| `WPanelScrollyCore` | 隨內容之面板高;縱向捲軸之可捲長 | 150;900 | 50;300 |
| `WTextareaCore` | 自動高 | 194 | 80(僅下一幀偵測前改回者) |
| `WSlider` | 提示與把手之中心差 | 0 | 15 |
| `WTooltip`、`WPopup`(`buildPopper`) | 彈窗與觸發區之中心差 | 0 | 100(僅下一幀偵測前改回者) |

盤點:`rg -c "@domresize" src/components`,37 處、27 個元件(2027-01-01 重跑)。

| 處理方式 | 元件 |
|---|---|
| 只取事件所報者 | `WDialog`(內容)、`WExplorer`、`WListCheck`、`WPanelAvatar`、`WPanelBulge`、`WPanelDivideHorizontal`、`WPanelDivideVertical`、兩個 `Triple`、`WPanelDivideMulti`、`WPanelScrolly`、`WSlider`(面板)、`WTextSelect`、`WTextSuggest`、`WImageCascading` |
| 讀當下者並再量 | `WDrawer`、`WGroupChipScrollCore` |
| 另讀其他元素或當下之尺寸,以 `recheckResize` 再處理(盤點 `rg -n "recheckResize\(" src --glob "!*.umd.js"`:呼叫處 14,另 1 為函數本身;站點全集由 `unit-recheckResize` 守住) | `WBadge`、`WColorSelect`(`adjustMaxHeight`)、`WDialog`(面板、頁首)、`WListExpand`、`WListExpandItem`、`WListHorizontal`、`WListVertical`、`WPanelScale`、`WPanelScrollyCore`(面板、內容)、`WTextareaCore`、`WSlider`(提示位置);`WTooltip`、`WPopup` 經 `buildPopper` |

已知限制:`WGroupChipScrollCore` 之尺寸若於相鄰兩幀內往返兩次(再量之後、於同一幀內又改變並改回),捲軸之預留 8px 停在舊值,至下一次尺寸改變即恢復。
