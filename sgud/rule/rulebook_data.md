# 規則帳本(資料處理與共用函數)

本檔自 `rulebook.md` 分出(2026-12-19 只搬移,節號與標題不變);索引與本檔之用途見 `rulebook.md`。

## 六、日期處理:日曆核心 `WTimedayCore` 用 wsemi 日期函數,不自寫曆法運算

> 狀態:**生效**(2026-12-04 rwcv,已隨 2.5.88 發布;同日 cv866 星期改用 `getDayOfWeek`(排程第 866 項),未發布)。來源:使用者 2026-12-03 裁示(第 846 項):日期處理優先用 wsemi 之日期函數,不在各套件自寫曆法運算;dayjs 由 wsemi 統一提供、本套件不宣告。相依:`wsemi` ^1.9.99(`getDayOfWeek` 於 1.9.98 新增)。

### 6.1 單一擁有者與站點全集

- 擁有者:`src/components/WTimedayCore.vue`(日曆彈窗)。使用者:`WTimeday`、`WTimedayRangeCore`(→`WTimedayRange`)、`WTimeminuteCore`(→`WTimeminute`、`WTimeminuteRange`)。
- 盤點:`rg -n "new Date|Date\.UTC|getDay\(|getUTCDay|setUTC|setFullYear|dayjs|86400" src/components src/js --glob "!*.umd.js"`——命中只有 `WTimedayCore.vue` 之 `data` 初值(`new Date().getFullYear()`、`getMonth()+1`;讀現在之年月,非曆法運算,且隨即被 computed `changeValueFromPopup` 覆寫)。‹› 翻頁之 12↔1 進退年仍由元件自算(見 6.4)。

### 6.2 規則

- **R-TD-WSEMI**:月天數用 `getMonthLastDay`;**每月第一天之星期用 `getDayOfWeek`**(月首日字串 `YYYY-MM-01`,回傳值即前方空格數,0=日);今日用 `nowDay2str`;判日用 `isday`。不自寫星期、天數等曆法運算。點日格之日字串為純格式組合(年月由 `getYm`、日補 2 位),不作曆法運算:不用 `addDay`,因其會把超出當月之日進位到下月(舊語意為組出原字樣)。本套件 `package.json` 不宣告 `dayjs`。
- **R-TD-CAL**:日檢視之日格 = 當月 1 日星期數(0=日)個空格,其後 1 至當月末日;依格里曆(含年份 0000~9999 之閏年),**不受瀏覽器時區影響**(部份時區曾跳過整日,如 Pacific/Kiritimati 之 1994-12-31、Pacific/Guam 之 1844-12-31)。
- **R-TD-EMIT**:點日格發出 `'YYYY-MM-DD'`,年份固定 4 位(0000~9999)。
- **R-TD-TODAY**:`value` 非有效日(`isday`)時,觸發區顯示 `textEmpty`,彈窗開於**使用者瀏覽器本機之今日**並標示之(本機時區是日期選擇器之正確語意)。
- **R-TD-RANGE**:上下月或年箭頭翻出 0000~9999 之外時,`getMonthLastDay` 回 `''`、`getDayOfWeek` 回 `null`,**不顯示任何日格(含前方空格)**(不會發出 `isday` 不收之字串);翻回即復原。標頭與翻頁行為不變。(cv866 起不再輸出透明之前方空格:超出範圍之月份其 1 日不是星期日者,彈窗較 2.5.88 矮 6px,是星期日者高度相同;README〈Breaking changes〉。)

### 6.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-TD-WSEMI(接線) | `unit-timedayWeekday` | 以替身取代 `wsemi/src/getDayOfWeek.mjs`(webpack alias):呼叫引數恰為一次 `YYYY-MM-01`、回傳值即前方空格數(`null` 為 0);含年份 0000、0050、0099、2011、9999 |
| R-TD-CAL、R-TD-RANGE | `unit-timedayWeekday` | 年份 0000~9999 全部 120,000 個月之前方空格與日數(參考解);具體值表(0000~0100、閏年二月、整日跳過之月);選取日標示;-1、10000 年無任何日格;6 個主機時區(UTC、Apia、Kiritimati、Asuncion、Santiago、Lord_Howe;子行程 `env.TZ` 並斷言 offset 生效)各比對全部月份 |
| R-TD-CAL | `e2e-timeday` | 8 時區(Taipei、Los_Angeles、Kiritimati、Apia、Asuncion、Santiago、Lord_Howe、London)各 16 個月(閏年、百年、四百年、跨年、日光節約月、午夜撥時月、整日跳過月、9999-12、1582-10);上下月翻頁跨年;Kiritimati 1994-12、Guam 1844-12、Apia 2011-12 全部日格、其次月日格、點被跳過之日;年份 0000~0100 之日格與選取日。參考解(`test/tools/calendarRef.mjs`)為不經 `Date` 之 Sakamoto 星期演算法與閏年公式(自檢案) |
| R-TD-EMIT | 同上 | 4 個一般日、0999、0050、0000-02-29、9999-12-31:`input` 值、收合、觸發區顯示;點被時區跳過之日;翻到次月後點日(發出顯示月)、`update:focused=false` |
| R-TD-TODAY | 同上 | 固定時刻,三時區(同一時刻日期不同;含 2020-02-29):空字串、不存在之日、非日字串 |
| R-TD-RANGE | 同上 | 9999-12 往後、0000-01 往前:不顯示日格、翻回復原、無 `input` |

- 測試頁 `test/tools/e2e-entry-timeday.mjs`;單元測試以 `test/tools/unit-entry-timedayCore.mjs` 把 `WTimedayCore.vue` 打包為 node 模組(`bundleEntry` 之 `opt.node`、`opt.alias`,`WPopup.vue` 抽換為空模組)直接呼叫 computed;兩者之 `E2E_SRC_DIR` 環境變數皆可指向修前或變異副本之 `src`。瀏覽器時區以 `openPage` 之 `opt.timezoneId` 指定,並斷言 `Intl` 時區與 `getTimezoneOffset()` 已生效。
- 有效性證明(2026-12-04 cv866 實測):改前元件(星期為自寫 UTC 取法)單元 9 綠 2 紅(接線、超出範圍)、e2e 19 綠 2 紅(超出範圍兩案);其餘改前即綠,屬行為保持。變異 10 種各至少 1 案轉紅(星期改回自寫 UTC 取法、月首改 02 日、引數給 `YYYY-MM`、`null` 退回 1、週日退回 7、取選取日之星期、取本機 `getDay`、星期加 1、取次月、天數改本機 `new Date`);拿掉 `|| 0` 為等價(`getDayOfWeek` 值域只有 0~6 與 `null`,`i < null` 與 `i < 0` 之迴圈次數皆 0,已逐值實測)。新舊元件(舊者併舊版 wsemi 1.9.97 打包)真瀏覽器彈窗逐像素:8 時區 × 20 個 `value` × 日/月檢視 320 組位元組相同(正對照判異);超出範圍之月份舊彈窗高 85px、新 79px。外審(sol)舉出之三種錯誤實作(星期恰為 2 時改回自行取、超出範圍之二月顯示 28 日、選取日不比月份)於補案後各有案轉紅。
- 有效性證明(2026-12-04 rwcv 實測):改前元件 8 綠 6 紅(時區跳日 2、年份 0000~0099 1、發出值 1、超出範圍 2;今日語意 3 案改前即綠,屬行為保持);變異 9 種各至少 1 案轉紅(天數改回 `new Date`、星期改回 `new Date`、星期取本機 `getDay`、發出值多 1 日、年份不補位、今日改取 UTC、超出範圍退回 31 日、發出值改回舊組字串、星期之月份錯位)。
- 新舊行為對拍(同日,一次性):①窮舉年份 0000~9999 全部月份與日(7 時區,子行程 `env.TZ` 並確認生效):天數只在 0000-02 與時區跳日月份不同、星期只在年份 0000~0099 不同、發出值只在年份 0000~0999 不同;②真瀏覽器新舊元件逐像素:15 個 `value` × 日/月檢視 × 3 時區共 90 張位元組相同(正對照 2 組判為不同)。

### 6.4 已知限制(文件化)

- 超出 0000~9999 之月份只能以 ‹›／年箭頭翻出(`value` 在 0000-01 或 9999-12 時翻一次即到,其他合法年份需按很多次);該處不顯示任何日格(2.5.87 以前照算並顯示日期,點了發出 `isday` 不收之字串;2.5.88 起不顯示日期)。
- 上下月翻頁(`prevMonth`／`nextMonth`)之 12↔1 進退年仍為元件自算,未改用 `addMonth`:後者越界回 `''`,改用即須同時改「可翻出再翻回」之互動(待裁示)。
- 空值/無效值時之「今日」由 computed 快取:頁面開著跨過本機午夜,重開彈窗仍標示前一日(改前即如此,未改)。
- `data` 之 `displayYear`／`displayMonth` 初值仍為 `new Date()`,不作曆法運算且隨即被覆寫。
- `WTimedayRange`、`WTimeminute` 系列之日曆即本核心;其值之串接(日字串併時間)、事件與開合由 `test/e2e-timeRange.test.mjs` 涵蓋(對應表見規則帳本十七)。

## 七、輸入框之值檢測:`type` 詞彙與錯誤訊息之單一擁有者 `verifyInputValue`

> 狀態:**生效**(2026-12-08 wc1208;未發布)。來源:wsemi 1.9.108 移除 `verifyValue`(破壞性,排程第 920 項),本套件改用 `chkValue`;對外行為不變,判定變嚴者接受。相依:`wsemi` ^1.9.108(`chkValue` 自該版起)。

### 7.1 單一擁有者與站點全集

- 擁有者:`src/js/verifyInputValue.mjs`,`verifyInputValue(value, type, { funCustom })` 回 `{ value, err, errmsg }`。判定用 wsemi `chkValue`;`type` 詞彙、無效時之取值與訊息為本套件之對外行為,不取 wsemi 之訊息、不引用 wsemi 之 `_` 內部模組。
- 呼叫站點(盤點:`rg -n "verifyInputValue" src`):`WTextCore.vue` `updateValue`(`type`、`funVerify` 取元件 props;`WText` 轉傳;`WTextSuggestCore` 用預設 `'any'`)、`WTextIntCore.vue` `changeContent`(固定 `'isp0int'`)。`WTextareaCore.vue` 不檢核(`errmsg` 恆為 `''`)。
- 對外事件:`WTextCore`/`WText` 之 `input`、`change`、`blur`、`enter`、`select` 帶 `(value, errmsg, ev)`;`WTextInt` 之 `input(Number)`、`error(errmsg)`。

### 7.2 規則

- **R-IV-MAP / R-IV-INVALID**(判定與無效時之結果;`str` 為原始字串):

| `type` | 判定 | 無效時 `value` | 無效時 `errmsg` |
|---|---|---|---|
| `'any'`(預設) | `str` 或 `chkValue(v,'N3')` | `''` | 需要為字串或數字 |
| `'isstr'` | `chkValue(v,'S2')` | `''` | 需要為字串 |
| `'isnum'` | `chkValue(v,'N2')` | `0` | 需要為數字 |
| `'isp0num'` | `'N2'`,`{min:0}` | `0` | 需要為含0的正浮點數 |
| `'isn0num'` | `'N2'`,`{max:0}` | `0` | 需要為含0的負浮點數 |
| `'isint'` | `'N2'`,`{int:true}` | `0` | 需要為整數 |
| `'ispint'` | `'N2'`,`{int:true,min:1}` | `0` | 需要為不含0正整數 |
| `'isp0int'` | `'N2'`,`{int:true,min:0}` | `0` | 需要為含0正整數 |
| `'isnint'` | `'N2'`,`{int:true,max:-1}` | `0` | 需要為不含0負整數 |
| `'isn0int'` | `'N2'`,`{int:true,max:0}` | `0` | 需要為含0負整數 |
| 其他(含 `''`、`'isfun'`、原型鍵) | 一律無效 | `null` | 需要指定驗證類型 |

- **R-IV-VALID**:有效時 `value` 為**輸入值本身**(不取 `chkValue` 之轉換值;數字字串仍為字串,v-model 之值型別不變)、`errmsg` 為 `''`。
- **R-IV-CUSTOM**(`type='custom'`):`funCustom` 非函數即拋錯;回傳須含 `err`(布林)、`errmsg`(`err` 為 true 時為非空字串)、`value`(數字或字串),不合即拋固定訊息;`funCustom` 拋錯原樣外拋;回傳原生 Promise(async)時掛空拒絕處理,不留未處理之拒絕。`type` 給函數(prop 宣告 String,僅沿用舊行為)時 `value = type(v)`、不判錯。
- **與 wsemi `verifyValue` 之差異(刻意,README〈Breaking changes〉)**:數字類不收 ±Infinity(數值與字串)、`0x`/`0b`/`0o` 字串、溢位與下溢字串;整數類另不收超出安全整數與轉換遺失小數之字串;`'any'` 不收數值 ±Infinity(鍵入值為字串,不受影響)。無任何輸入由無效變有效。

### 7.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-IV-MAP、R-IV-VALID、R-IV-INVALID | `unit-verifyInputValue` | 寫死之期望表 68 列 × 10 種 `type` = 680 格:與舊版相同之有效、無效格,及刻意變嚴格(分案);未列之 `type` |
| R-IV-CUSTOM | 同上 | 傳入值與回傳三鍵、各項拋錯、原錯誤物件外拋、async 拒絕無 `unhandledRejection`、非原生 thenable 不呼叫 `then`、`type` 給函數 |
| 站點接線 | `e2e-textVerify`(15 案,真鍵盤滑鼠) | `WText` 各類 `type` 之事件值、值型別、訊息與框內文字(含 `blur`);`WTextInt` 之 `input`/`error`、`valueMax`、加減鈕、原值 0 之無效輸入;判定變嚴 4 案 |

- 分辨力驗證:`e2e-textVerify` 之 `E2E_SRC_DIR` 可指向修前或變異副本之 `src`。
- 有效性證明(2026-12-08 實測):同一單元測試改接舊版 `verifyValue` 為 33 綠 9 紅(紅者恰為 9 個「判定變嚴」案);逐格對拍 680 格:相同 590、變嚴 90、無變寬;隨機輸入 2 組各 30 萬值 × 10 `type`,差異全屬 7.2 所列類別;`e2e-textVerify` 對改前元件(接舊版 `verifyValue`)11 綠 4 紅(紅者恰為 4 個「判定變嚴」案);變異測試(`verifyInputValue.mjs`)157 個殺 154,存活 3 個皆為 `chkValue` 之 `name` 引數改 `undefined`(該引數只影響其回傳之 `msg`,本函數只讀 `ok`,等價,以哨兵實測)。

### 7.4 已知限制(文件化)

- `funCustom` 為已撤銷之函數 Proxy 時,舊版 `verifyValue` 改拋固定訊息,現原樣拋引擎之 `TypeError`(該轉寫在 wsemi 內部模組,不引用;經元件 props 不會出現此形狀)。
- `WColorSelectInput` 原給 `WText` 傳 `funVerify` 而未給 `type='custom'`,該函數從未被呼叫;2026-12-24 起改為 `type='custom'` 且保留使用者所打之文字,有效與夾限由 `src/js/colorSelectValue.mjs` 處理(`rulebook_components.md` R-CS-INPUT)。

## 八、prop 新舊值之比對:`isPropUnchanged` 為公開之深層模組(單一擁有者)

> 狀態:**生效**(2026-12-13;未發布)。來源:下游兩個圖表類套件各有一份位元組相同之複本,先收斂為本套件單一擁有者;本階段只新增模組與測試,**無任何元件呼叫它**,下游改接另案。相依:`wsemi`(`isobj`)與 `lodash-es`(`isEqual`,與 `WTree.vue` 同以 `lodash-es/isEqual.js` 匯入)。

### 8.1 單一擁有者與站點全集

- 擁有者:`src/js/isPropUnchanged.mjs`,`isPropUnchanged(nv, ov)` 回布林:`true`＝視為未變更(使用端可略過重繪),`false`＝視為已變更。供 Vue 2 `watch`(含 `deep: true`)之處理函數判定是否真有變更。
- 用途之由來:Vue 2 之 deep watcher 於物件內部被就地異動時,處理函數收到之 `nv` 與 `ov` 是同一個參照;父層換成新物件時則是不同參照,其內容可能與舊者相同(如模板內之物件字面值,每次重繪皆產生新物件)。故同一參照之物件須判為已變更,不同參照之物件須比內容。
- 呼叫站點(盤點:`rg -n "isPropUnchanged" src`):**無**(本套件內暫無元件使用);下游改接為後續階段,於本套件發布後進行。
- 公開方式:`package.json` 無 `exports` 與 `files` 限制,`src/js/*.mjs` 隨包發布,使用端以 `w-component-vue/src/js/isPropUnchanged.mjs` 深層匯入(同 `domResize.mjs`)。`.jsdoc` 已涵蓋 `src/`,不另登錄。

### 8.2 規則

「物件」一律指 wsemi `isobj`(`Object.prototype.toString` 之標籤為 `[object Object]`):一般物件、類別實例與無原型物件為物件;陣列、`Date`、`Map`、`Set`、函數、包裝原始值、`RegExp`、`Error` 不是。

| 規則 | 條件 | 回傳 |
|---|---|---|
| **R-PU-SAME-OBJ**(B1) | `nv === ov` 且為物件 | `false`(已變更:內部被就地異動) |
| **R-PU-SAME-PRIM**(B2) | `nv === ov` 且非物件(含 `null`、`undefined`、`0` 與 `-0`、陣列等非物件之同一參照) | `true` |
| **R-PU-DEEP**(B3) | 不同參照且兩者皆為物件 | `isEqual(nv, ov)`:相等 `true`(B3a)、不等 `false`(B3b) |
| **R-PU-OTHER**(B4) | 其餘:原始值不同、`NaN` 對 `NaN`、物件對原始值或 `null`、物件對陣列、不同參照之非物件 | `false` |

- 物件之判定固定為 `isobj`,不加 `Array.isArray` 等額外型別;疑慮見 8.4,不在程式內改。

### 8.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-PU-SAME-OBJ、R-PU-SAME-PRIM、R-PU-DEEP、R-PU-OTHER | `unit-isPropUnchanged`(37 案) | 檔頭寫明行為表(B1～B4);每案以 `//格:` 註明對應之格。含:同一參照之物件(含就地 `push` 後)、原始值池(含 `NaN`、`undefined`、`null`、`bigint`、`symbol`)、不同參照之相等與不等物件(巢狀、陣列、鍵順序、`NaN`、`0` 與 `-0`、`Date`、函數、類別實例與無原型物件)、21 個等價類之 441 對物件池、原始值等價類逐對、物件對原始值、非物件型別(陣列、`Date`、`Map`、`Set`、函數)、偽造 `Symbol.toStringTag` 之陣列(`isobj` 為真而 `isEqual` 視為陣列)、下游既有 9 案逐案搬入 |
| 接線(行為經 Vue 2 實際觸發) | 同上,`接線: Vue2 deep watcher之新舊值` 2 案 | 以 `new Vue` 之 deep watcher 實測:`push` 時 `nv === ov` 且回 `false`;換成內容不同之新物件回 `false`;換成內容相同之新物件回 `true`;原始值 prop 變更回 `false` |

- 分辨力驗證:測試內多處以前提斷言守住鑑別力(如 `isobj`、`isEqual` 之結果、池中各類之筆數下限),前提不成立即令測試失敗。
- 有效性證明(2026-12-13 實測):①新測試對新模組與下游兩份舊複本皆 37/37 綠;②逐對比對新模組與兩份舊複本於笛卡兒積輸入 3192 筆(同一參照與不同參照兩種模式),差異 0,比對工具先以 8 個單點變異驗過皆能判為不同;③機械變異(`src/js/isPropUnchanged.mjs` 14 個)殺 14、存活 0;另 8 個手作變異皆被新測試殺死;④單元測試全套 233 案 0 失敗。未跑 e2e:本模組無元件呼叫,e2e 之被測物未受影響。

### 8.4 已知限制(文件化,不修)

- 頂層為**陣列**(及 `Date`、`Map`、`Set`、函數)之 prop 不屬 `isobj` 之物件:同一參照回 `true`(視為未變更),故於 deep watcher 下,陣列被就地 `push` 時處理函數會誤判為未變更而略過;不同參照而內容相同者回 `false`(視為已變更)。目前已知之下游呼叫端只傳物件與原始值,不受影響;若日後要傳陣列 prop,須另案決定(例如把 `Array.isArray` 視為物件),不在本階段改。
- `NaN` 對 `NaN`:兩者不全等(`NaN !== NaN`),故回 `false`(已變更);要視為未變更者,使用端自行處理。
- `isEqual` 對無原型物件、一般物件與類別實例之判定不具遞移性(無原型物件與成員相同之一般物件、類別實例皆判相等,而一般物件與類別實例判不等);等價類測試池因此不含無原型物件,另以專案案例單獨釘住。
- 不同參照之物件為深度比對,成本隨物件大小增加;使用端若傳入極大之物件(如整份資料點陣列於物件內),須自行評估。

## 十、表格類共用函數:`cvCellText`、`pickRowsByKeys`、`autoComparator`、`filterRowsByAll` 為公開之深層模組(單一擁有者)

> 狀態:**生效**(2026-12-17;未發布)。來源:排程第 1279 項(使用者 2026-12-16 裁示:下游兩個表格類自有套件各有重複之 4 個函數,統一由本套件提供)。本階段只新增模組與測試,**無任何元件呼叫它們**;下游複本之改接與刪除另案。相依:`wsemi`(`isnull`、`isundefined`、`isstr`、`isnum`、`isnan`、`cstr`、`isarr`、`iser`、`isestr`、`cdbl`、`binstr`)與 `lodash-es`(`get`、`size`、`join`、`values`;由 wsemi 帶入而免宣告,與 `WTree.vue`、`isPropUnchanged.mjs` 同以 `lodash-es/<函數>.js` 匯入)。

### 10.1 單一擁有者與站點全集

- 擁有者(各一檔,函數名＝檔名,`export default`):

| 函數 | 檔 | 用途 |
|---|---|---|
| `cvCellText(v)` | `src/js/cvCellText.mjs` | 表格儲存格值轉顯示字串(物件與陣列直接交給 DOM 會被當成節點而拋錯,故統一轉字串) |
| `pickRowsByKeys(rows, keys)` | `src/js/pickRowsByKeys.mjs` | 依 `keys` 由各列取出欄位(下載、上傳與輸出時只保留顯示中欄位並使各列皆具完整之 `keys`) |
| `autoComparator(a, b)` | `src/js/autoComparator.mjs` | 欄位排序用之自動轉型比較函數(可直接給 `Array.prototype.sort`) |
| `filterRowsByAll(rows, filterall)` | `src/js/filterRowsByAll.mjs` | 全表過濾(對各列全部欄位值之串接字串做包含比對) |

- 用途之由來:下游兩個表格類自有套件各有一份相同之 4 個函數(後者由前者複製後再加固),已出現行為分歧(10.4);收斂為本套件單一擁有者,下游改接後各自刪除複本。
- 呼叫站點(盤點:`rg -n "cvCellText|pickRowsByKeys|autoComparator|filterRowsByAll" src`,2026-12-17 實跑:22 筆命中、4 檔,皆為各模組自身之 JSDoc、函數與匯出〔`autoComparator` 4、`cvCellText` 9、`filterRowsByAll` 5、`pickRowsByKeys` 4〕):**無元件或其他模組呼叫**;下游改接為後續階段。新增站點前先跑此指令,命中 0 或遠多於上列者,是指令寫錯。
- 公開方式:`package.json` 無 `exports` 與 `files` 限制,`src/js/*.mjs` 隨包發布(2026-12-17 實跑 `npm pack --dry-run`,檔案清單含此 4 檔),使用端以 `w-component-vue/src/js/<函數名>.mjs` 深層匯入(同 `isPropUnchanged.mjs`、`domResize.mjs`)。不經主入口 `WComponentVue.vue` 匯出,故不增加既有 UMD 之內容;使用端之打包器只含被匯入之函數與其相依(rollup 實測見 10.3)。`.jsdoc` 已涵蓋 `src/`,不另登錄;`README.md` 無 `src/js` 清單,未改。

### 10.2 規則

| 規則 | 內容 |
|---|---|
| **R-TF-CELLTEXT** | `cvCellText(v)` 恆回字串、不拋錯、不改輸入。依序:①`null`、`undefined` → `''`;②字串或數字(wsemi `isstr`、`isnum`;數字含 `Infinity`、`-Infinity`,不含 BigInt)→ `cstr(v)`(`-0` 得 `'0'`),`NaN`(wsemi `isnan`;字串 `'NaN'` 屬字串)→ `'NaN'`(2026-12-24 起;原依 ③ 得 `'null'`,看似空值);③其餘(物件、陣列、布林、`Date` 等)→ `JSON.stringify(v)`,物件與陣列內之 `NaN` 仍依 JSON 為 `null`;結果非字串(函數、`Symbol` 得 `undefined`、`toJSON` 回 `undefined`)或拋錯(循環參照、BigInt、`toJSON` 或 getter 拋錯、已撤銷之 Proxy)→ `''`。 |
| **R-TF-PICK** | `pickRowsByKeys(rows, keys)`:`rows` 或 `keys` 非陣列,或 `keys` 為空陣列 → `[]`;否則回新陣列,長度與列序同 `rows`,各列為新物件,鍵序同 `keys`(重複之 key 只留一個),值為 lodash `get(row, key, '')`:`key` 可為路徑(如 `'a.b'`),結果之鍵名為 key 字串本身;預設值只代 `undefined`(`null`、`0`、`false`、`NaN` 維持原值);列為 `null`、`undefined` 或原始值時各鍵為 `''`;列內字面含點之自有鍵優先於巢狀路徑;值為物件或陣列者以同一參照傳出;不改輸入。 |
| **R-TF-PROTO** | `pickRowsByKeys` 之值一律以**自有鍵**寫入,含鍵名 `'__proto__'`(以賦值寫入會改設原型而非建立自有鍵,值被忽略或改變原型);結果物件之原型恆為 `Object.prototype`;自有 `'__proto__'` 鍵可列舉、可寫入、可設定,經 `JSON.stringify` 保留。僅鍵名為 `'__proto__'` 者以 `Object.defineProperty` 寫入,其餘仍賦值(200 萬次儲存格寫入實測:全用 `defineProperty` 1045 ms、賦值 258 ms、賦值加 `'__proto__'` 守門 172 ms)。 |
| **R-TF-CMP** | `autoComparator(a, b)` 恆回數字、不拋錯、不改輸入,可直接作 `Array.prototype.sort` 之比較函數。依序:①以 wsemi `iser` 判無效(`null`、`undefined`、`''`、`NaN`、空物件、空陣列;`0`、`false`、`' '`、非空物件與陣列、函數、`Symbol`、BigInt、`Date` 皆非無效):兩者皆無效 `0`,僅 a 無效 `-1`,僅 b 無效 `1`;②兩者皆 `isnum`(數字或數字字串,含前後空白者與 `Infinity`):`cdbl(a) - cdbl(b)`(`Infinity` 經 `cdbl` 取 `Number.MAX_VALUE`,同號相減為 `0` 而非 `NaN`;結果可為 `-0`,如 `(-0, 0)`,數值等於 `0`);③兩者皆非空字串:長度(lodash `size`)不同回長度差(短者在前),相同回 `a.localeCompare(b)`;④其餘(數字對非數字字串、布林、函數、BigInt、`Date`、非空物件等)回 `0`,不轉型比較。 |
| **R-TF-FILTER** | `filterRowsByAll(rows, filterall)`:`rows` 非陣列 → `[]`;`filterall === ''` → 回輸入之同一陣列(同一參照,不逐列判斷);否則各列以 `join(values(row), '')`(依鍵序、無分隔字元、`null` 與 `undefined` 視為空)串接,經 wsemi `binstr`(字面、區分大小寫之包含判定)保留符合者,回新陣列(列為同一參照、序同輸入);只有 `''` 不過濾,`' '` 仍過濾;稀疏陣列之空洞不保留;不改輸入。 |

### 10.3 規則 → 測試

四檔皆在檔頭寫明行為表,每案以 `//格:` 註明對應之格;輸入皆為真實型別(真正之 `null`、函數、`Symbol`、循環參照物件,自有 `'__proto__'` 鍵以 `JSON.parse` 建立)。

| 規則 | 測試(案數) | 內容 |
|---|---|---|
| R-TF-CELLTEXT | `unit-cvCellText`(25 案) | T1 `null`、`undefined`(含不給引數);T2 字串原樣(中文、空字串、空白、換行、數字字串,不加引號、不 `trim`);T3 數字(含 `-0`、`Infinity`、`-Infinity`、`NaN`,不是 JSON 之 `'null'`);T4 物件與陣列(含其內之 `NaN`)、布林、`Date`、`Map`、`Set`、類別實例、成員為 `undefined` 或函數、`toJSON` 回字串、包裝物件;T5 函數、箭頭函數、類別、`async` 函數、`Symbol`、`toJSON` 回 `undefined` 或函數;T6 循環參照(物件與陣列)、BigInt、`toJSON` 與 getter 拋錯、已撤銷之 Proxy;T7 約 38 種輸入逐一恆回字串且不拋錯、不改動輸入 |
| R-TF-PICK、R-TF-PROTO | `unit-pickRowsByKeys`(25 案) | P1 `rows` 為 `null`、`undefined`、物件、字串、數字、布林、函數、`Set`、類陣列物件、不給引數;P2 `keys` 為空陣列與各種非陣列;P3 取值(缺鍵、`undefined`、`null`、`0`、`false`、`''`、`NaN`、路徑 `'a.b'`、字面含點之自有鍵、同一參照、列為 `null`);P4 自有 `'__proto__'` 鍵(值為物件與原始值、位於 keys 中間與末尾、屬性描述、`JSON.stringify` 往返、列無自有 `'__proto__'` 鍵時原型仍為 `Object.prototype` 且全域原型不被汙染、`constructor`、`toString`、`hasOwnProperty` 鍵);P5 新物件、不改輸入、鍵序、重複 key、端到端鍵集不變式 |
| R-TF-CMP | `unit-autoComparator`(26 案) | C1 無效值池全部配對;C2 僅一方無效(無效值池 × 有效值池雙向)、`0`、`false`、`' '` 非無效、無效判定先於數字比較;C3 數字、數字字串(含前後空白)、`0` 與 `-0`、`Infinity`;C4 非空字串長度先決、長度相同依 `localeCompare`(只斷言正負號,ASCII 配對另斷言等於 `a.localeCompare(b)`)、含數字與非數字之字串走長度路徑;C5 數字對字串、空白字串、布林、函數、`Symbol`、BigInt、`Date`、物件、類別實例回 `0`;另:各型別輸入池逐對不拋錯且回數字、反對稱與反身、`Array.sort` 實排 |
| R-TF-FILTER | `unit-filterRowsByAll`(22 案) | F1 `rows` 非陣列(`filterall` 為 `''` 與非空皆然);F2 `''` 回同一參照(含空陣列、含 `null` 列);F3 跨欄位串接、鍵序、大小寫、字面比對(正規式與萬用字元無特殊意義)、`' '` 仍過濾、中文、`null`、`undefined`、布林、巢狀值、空串接結果、稀疏陣列、重複呼叫一致、端到端(10 列 × 多個 `filterall`,期望值以串接字串 `indexOf` 獨立算出);F4 不改動輸入 |

有效性證明(2026-12-17 實測):

- 新測試 97 案對新模組全綠。
- **新測試對下游兩份舊複本**(逐字複製其函數本體至暫存模組,以同一組 97 案實跑):加固較晚之一份 92 綠 5 紅,5 紅皆為 R-TF-PROTO 之自有 `'__proto__'` 案;較早之一份 85 綠 12 紅,即 10.4 之差異①～④(`cvCellText` 4 案、R-TF-PROTO 5 案、`pickRowsByKeys` 非陣列輸入 2 案、`filterRowsByAll` 非陣列輸入 1 案)。證明測試有鑑別力,且本模組與較晚之舊複本只差自有 `'__proto__'` 鍵。
- 機械變異(主控之 `mutcheck`,4 個 `src/js` 檔共 114 個變異,以新測試 4 檔判殺)殺 114、存活 0、逾時 0;各檔 `autoComparator` 42、`pickRowsByKeys` 37、`cvCellText` 21、`filterRowsByAll` 14。第一輪(`filterRowsByAll` 以 `for` 迴圈實作時)為 119 個,殺 117、存活 2(迴圈邊界之等價變異:起始值 `0→-1`、`<→<=`,因空洞與越界皆得空值而不改結果);改以 `Array.prototype.filter` 實作後該二變異不復存在,結果不變(稀疏陣列之空洞兩者皆不保留,以專案案釘住),重跑 0 存活。
- 打包器取用(rollup 4.69、`@rollup/plugin-node-resolve`、`@rollup/plugin-commonjs`,離線):各函數單獨匯入之產物只含該函數(未含另三者之函數宣告);lodash 只含該函數所用者(`pickRowsByKeys` 含 `get`、`autoComparator` 含 `size`、`filterRowsByAll` 含 `join` 與 `values`、`cvCellText` 不含);四者全匯入之產物含全部;各產物以 node 執行皆成功,輸出與 JSDoc 範例一致。
- 單元測試全套(`npm test`,`quiet-run --lock`):見 `sgud/state/state.md` 最近一次驗證。未跑 e2e:本模組無元件呼叫,e2e 之被測物未受影響。

### 10.4 已知限制(文件化,不修)

- **與下游兩份舊複本之差異(使用者於任務中指明①②,其餘為本輪實測發現,皆以本節規則為準)**:①`cvCellText` 對函數(以及 `Symbol`、`toJSON` 回 `undefined` 者)較早之舊複本回 `undefined`(將其交給 DOM 為空白但型別非字串),本模組一律回 `''`;②`pickRowsByKeys` 之自有 `'__proto__'` 鍵,舊複本以賦值寫入而遺失或改變原型,本模組保留為自有鍵;③`pickRowsByKeys` 之 `rows`、`keys` 非陣列時,較早之舊複本以 lodash `map`、`each` 迭代物件之值或字串之字元,本模組回 `[]`;④`filterRowsByAll` 之 `rows` 為非陣列物件且 `filterall` 非空時,較早之舊複本以 lodash `filter` 迭代物件之值,本模組回 `[]`。③④之輸入為下游表格元件不會給之型別。
- `pickRowsByKeys`:列不具自有 `'__proto__'` 鍵而 `keys` 含 `'__proto__'` 時,lodash `get(row, '__proto__', '')` 沿原型鏈取得該列之原型(`Object.prototype`),成為結果之自有值(結果物件之原型仍為 `Object.prototype`)。屬 lodash 之取值規則,依行為表之 `get(row, key, '')` 不改;`keys` 含 `'__proto__'` 者宜自行避免。
- `cvCellText`:BigInt 非 `isnum` 且使 `JSON.stringify` 拋錯,得 `''`;`Date` 得帶引號之 ISO 字串(如 `'"1970-01-01T00:00:00.000Z"'`)而非 `toString`。
- `autoComparator`:①長度用 lodash `size`(代理對字元算 1 個,如 `'😀'` 為 1,`.length` 為 2),與兩份舊複本相同,行為表未釘此點;②`localeCompare` 之次序依執行環境之 ICU,測試只斷言正負號;③**數字字串與非數字字串混排時不滿足遞移性**(行為表③④所致,兩份舊複本相同):`'0.0001'` 與 `'1'` 皆為數字字串,依數值 `'0.0001' < '1'`;`'0.0001'` 與 `'abc'` 走長度路徑得 `'0.0001' > 'abc'`,`'abc'` 與 `'1'` 得 `'abc' > '1'`,成環;`Array.sort` 之結果隨輸入次序而異(2026-12-17 實測:`['0.0001','1','abc']` 與 `['abc','1','0.0001']` 排為 `['0.0001','1','abc']`,`['1','abc','0.0001']` 排為 `['1','abc','0.0001']`)。同欄資料型別一致(全為數字或全為非數字字串)時不發生;欄位混有兩類字串時,使用端須自行處理或另案修訂行為表。④結果可為 `-0`(如 `(-0, 0)`)。
- `filterRowsByAll`:各列以全部欄位值串接後比對,無分隔字元,故 `filterall` 可跨欄位誤中(如 `{ a: 'x', b: 'y' }` 被 `'xy'` 命中),此為行為表所定。極大之 `rows` 每次過濾皆重新串接各列,成本隨資料量線性增加,使用端須自行評估是否防抖。
