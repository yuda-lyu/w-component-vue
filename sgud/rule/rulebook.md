# 規則帳本

本檔為套件設計與開發階段之規則帳本,為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.

## 一、建置腳本(`script.txt` 所執行之 `toolg/*.mjs` 與 jsdoc 列)之失敗與離開碼

> 狀態:**生效**(2026-10-14 主控複審 主控任務紀錄之 `run01-複審.md` 裁示採 A1+、B2;run02 實作)。R-B4、R-B5 **生效**(2026-10-15 使用者同意 D1;2026-10-16 run03 實作,報告 主控任務紀錄之 `run03-修正報告.md`)。全盤表:`tmp/build-exit-全盤.md`(66 格);審計回應:主控任務紀錄之 `run01-審計回應.md`。

### 1.1 軸與單一擁有者

- 列:`script.txt` 第 1(addVersion,被 w-pksupdate 改寫為執行)、2、4、5(jsdoc)、7、9、11、12、14、15 列;git/npm 列不屬之。
- 失敗點:輸入缺、輸入壞、相依解析失敗(相對/裸)、輸出不可寫、清空失敗、取代比對不到、行程中途被終止、成功路徑之誤導輸出。
- 觀察量:離開碼;w-pksupdate 判定(node 列:離開碼非 0 或輸出含 `[RollupError]`;`.bin` 與 git 列不判定;dist 閘門只攔「dist 有刪除且無產出」);產物狀態。
- 單一擁有者:
  - 離開碼:各腳本之頂層。非同步流程於頂層 `.catch` 印至 stderr 並設 `process.exitCode = 1`;同步流程以未捕捉例外結束(ESM 頂層同步拋錯在 `--unhandled-rejections` 之 default/warn/none 皆為 1,2026-10-14 實測)。同步腳本內呼叫之 async 函式(如第 11 列之 w-package-tools `extractHtml`)須接其 promise,失敗印出並設 `process.exitCode = 1`(第 11 列以 `Promise.allSettled` 統一處理;第 9 列 `rollupVueToHtml`、第 15 列 `rollupFiles` 以 `.catch`,同第 7 列)。
  - 清空:依 dspec〈自有套件之發布與建置腳本〉規則 4,`toolg/cleanFolder.mjs`(dist、docs)與 `toolg/gExtractHtml.mjs`(test-html、test-action)皆直接呼叫 w-package-tools 之 `cleanFolder`,不另包裝(2026-11-02 撤原 `toolg/cleanFolderStrict.mjs`)。
  - 範例檔名公式 `${kbname}_${cvCasename(casename)}`:`toolg/getExampleFn.mjs`(唯一;2026-10-16 由兩處手寫收斂,原載「仍手寫兩處(`toolg/gExtractHtml.mjs:245-246`、`src/components/demolink.vue:75-78`)」)。站點全集(盤點:`rg -n "getExampleFn|cvCasename" toolg src test`):`toolg/gExtractHtml.mjs`(產製 `test-html/<檔名>.html`、`test-action/<檔名>.action.json` 及撞名檢查)、`src/components/demolink.vue`(app 之範例頁網址 `https://yuda-lyu.github.io/<pkgname>/examples/<檔名>.html` 與原始碼網址 `https://github.com/yuda-lyu/<pkgname>/blob/master/docs/examples/<檔名>.html`)、`test/unit-exampleNames.test.mjs`。第 12 列 `toolg/gDocExams.mjs` 依 test-html 之實際檔名複製至 `docs/examples/`,不另算檔名。`cvCasename` 只被 `getExampleFn` 引用。
  - 範例全集:`src/AppZone*.vue` 內每個 `<demolink>` 之 (kbname, casename);盤點:`rg -c "<demolink" src --glob "AppZone*.vue"`(2026-10-16:84 檔、1510 個)。

### 1.2 規則

- **R-B1** `script.txt` 之每個 node 建置列,產製失敗(來源缺、語法錯、匯出不符、相依解析失敗、寫檔失敗)一律以非 0 離開碼結束,失敗原因印至 stderr;不得 catch 後只印出。理由:w-pksupdate 以離開碼判定,`[RollupError]` 字樣只涵蓋 Rollup 自身之解析錯誤(實測 Babel 語法錯、字串 reject、fs 錯誤皆無此字樣)。
- **R-EXIT**(離開碼須顯式設定)非 0 離開碼不得依賴 Node 之 unhandled-rejections 預設模式:非同步流程明設 `process.exitCode = 1`;同步流程以未捕捉例外結束。理由:`NODE_OPTIONS=--unhandled-rejections=warn` 時未處理 rejection 為 0(實測)。
- **R-B2** 清空步驟(dist、docs、test-html、test-action)一律依 dspec〈自有套件之發布與建置腳本〉規則 4,直接呼叫 w-package-tools 之 `cleanFolder`(`toolg/cleanFolder.mjs` 即 `cleanFolder('dist')`、`cleanFolder('docs')`;`toolg/gExtractHtml.mjs` 清 test-html、test-action),本套件不另寫包裝(2026-11-02 使用者裁示統一,撤原 `toolg/cleanFolderStrict.mjs` 及其「本層」重試與回驗規則)。失敗即拋錯、腳本以非 0 離開之行為由上游負責(2026-10-29 主控裁示,依 w-package-tools 1.1.21 之設計):
  - 上游 `w-package-tools` `cleanFolder`(失敗即拋錯並重試,2026-10-16 `1e957dc` 起;本套件實測 1.1.21)非 `success` 即拋 `can not clean folder[絕對路徑]: 原因`;**占用類**(EBUSY、EPERM、ENOTEMPTY、ENOENT)由上游自行重試 10 次、間隔 300 ms,仍失敗才拋;**非占用類**(目標為檔案、無法建立〔上層為檔案〕、未給路徑、目標為連結、根目錄或 cwd 與其上層)首次即拋、不重試(`node_modules/w-package-tools/src/cleanFolder.mjs:7-13` JSDoc、`src/buildCheck.mjs:536-541,610-614`;其自帶測試 `test/unit-cleanFolder.test.mjs:62-74`、`unit-wsemipContract.test.mjs:144-158` 同)。
  - 本套件之測試只驗**發布列可觀察之結果**(離開碼、stderr 含 `can not clean folder[` 與目標絕對路徑、目標不被改動、占用時之重試與解除後成功),以副本並指定 cwd 執行 toolg 腳本(規則 4);上游內部之各種失敗形狀(如「目標不存在且上層為檔案」)由 w-package-tools 自身測試負責,toolg 腳本之目標皆為 cwd 相對路徑,無法由本套件之測試造出。
- **R-B3** 受追蹤之 worker 產物(`src/js/convertToTreeWk.wk.umd.js`、`src/js/flattenTreeWk.wk.umd.js`)對可結構化複製之輸入,結果須與 wsemi 非 worker 版深度相等(含鍵順序);一般呼叫結束後不得殘留 worker。
- **R-B4** 每個範例之輸出檔名(`getExampleFn(kbname, casename)`)全域唯一;第 11 列於產製前(清空 test-html、test-action 與寫檔之前)以全部 AppZone 之 (kbname, casename) 檢查,撞名即把每組撞名之檔名與各來源(AppZone 檔、kbname、casename)印至 stderr 並以非 0 結束,不清空、不寫出任何範例頁。理由:後寫者會靜默覆寫前者,app 之連結指向錯置之內容(2026-10-14 實測 9 組,例 `docs/examples/w-popup_isolated.html` 實為 tooltip 範例)。撞名須改範例名稱來解,改名須使用者同意(全域規範 §10.1);改名時只改撞名者,以「看名稱即知是哪個範例」為準,`cvCasename` 只取前 4 段,故前 4 段須可區分。
- **R-B5** 每個 AppZone 檔內 demolink 之 kbname 等於檔名所示之元件名(`_.kebabCase` 檔名去 `AppZone` 與 `.vue`,例 `AppZoneWTooltip.vue` → `w-tooltip`)。只由測試把關,第 11 列不檢查(建置行為之變更限於使用者同意之 D1)。理由:kbname 誤植而未撞名時,範例頁會靜默掛在別的元件名下(D1 之 tooltip 即此類,只是剛好撞名才被發現);2026-10-16 實測 1510 個中只有該 1 個不符。
- **成功路徑不印錯誤字樣**:建置腳本呼叫 w-package-tools 時明給 `runin: 'browser'`(未給時其印 `invalid runin[null]`);第 9 列因 `rollupVueToHtml` 不轉交 runin 而無法消除(上游)。

### 1.3 規則 → 測試

| 規則 | 測試檔 | 案例 |
|---|---|---|
| R-B1、R-EXIT | `test/unit-buildScripts.test.mjs` | 第 7 列:來源缺、語法錯、無預設匯出、相對引用缺、產物路徑為資料夾 → 非 0 且 stderr 含原因;來源缺、語法錯另於 `NODE_OPTIONS=--unhandled-rejections=warn` 下非 0;成功 → 0、兩產物為 ES module 預設匯出、無 `invalid runin` |
| R-B1、R-EXIT(第 11 列寫檔) | 同上 | 第 11 列:範例頁寫檔失敗(casename 含路徑分隔字元)→ 非 0 且 stderr 含 `ENOENT`,於 `NODE_OPTIONS=--unhandled-rejections=warn` 下亦非 0(2026-10-16 補:`extractHtml` 為 async,其內寫檔失敗原為未處理之 rejection,warn 模式下以 0 結束,實測) |
| R-EXIT(第 9、15 列) | 同上 | 第 9 列 App.vue 語法錯、第 15 列元件語法錯 → 於 `NODE_OPTIONS=--unhandled-rejections=warn` 下亦非 0(2026-10-16 補:`rollupVueToHtml`、`rollupFiles` 為 async 而腳本未接 promise,warn 模式下以 0 結束,實測;第 2、12、14 列為同步流程,兩模式皆 1) |
| R-B1(兄弟守門) | 同上 | 第 2 列 README 缺、第 9 列 App.vue 語法錯、第 11 列 AppZone 無 template、第 12 列 test-html 缺、第 14 列 components 缺、第 15 列元件語法錯 → 非 0;第 15 列成功無 `invalid runin` |
| R-B2 | 同上 | 第 4 列(副本並指定 cwd 執行 `toolg/cleanFolder.mjs`):可清空 → 0 且 dist、docs 皆空;dist、docs 不存在 → 0 且皆建立為空資料夾;dist 為檔案 → 非 0、stderr 含 `can not clean folder[` 與目標之絕對路徑、目標檔案不被改動;docs 為檔案(dist 照常)→ 非 0、stderr 含目標、dist 已清空;dist 子資料夾持續占用(win32)→ 非 0,占用使清空失敗 ≥ 2 次(重試)且耗時 ≥ 2700 ms(上游 10×300 ms);暫時占用於重試期間解除(win32)→ 0、dist 與 docs 皆空,且確有經過占用(事件閘門)。第 11 列:test-html 子資料夾被占用 → 非 0 且不續行;test-action 子資料夾被占用 → 非 0 |
| (7.9 小項) | 同上 | `git check-ignore temp-<任意>.js` 命中 |
| R-B3 | `test/unit-workerFuncs.test.mjs` | 共用案例表(`test/tools/workerFuncsCases.mjs`)之可複製案例逐案:worker 版深度相等於 wsemi 非 worker 版且鍵順序相同;呼叫後 `page.workers()` 為 0;無 pageerror |
| R-B4 | `test/unit-exampleNames.test.mjs` | 來源:`src/AppZone*.vue` 每個 `<demolink>` 皆取得 (kbname, casename),以 `getExampleFn` 算出之檔名無重複(失敗訊息列出每組撞名之來源);demolink 與第 11 列皆經 `getExampleFn`、不再手寫 `cvCasename`。第 11 列(沙箱、合成輸入):跨檔同 kbname 撞名、同檔 casename 重複、前 4 段相同之截斷撞名、只差大小寫 → 非 0、stderr 列出撞名檔名與兩處來源、test-html 與 test-action 皆未寫出且舊頁未被清空;無撞名(含超過 4 段之 casename)→ 0,產出檔名集合等於 `getExampleFn` 之結果 |
| R-B5 | 同上 | 每個 AppZone 檔之每個 kbname 等於檔名所示之元件名 |

- 建置腳本沙箱之共用層:`test/tools/buildSandbox.mjs`(unit-buildScripts、unit-exampleNames 共用,2026-10-16 自 unit-buildScripts 抽出)。作法即 dspec〈自有套件之發布與建置腳本〉規則 4 之「副本並指定 cwd 執行 toolg 腳本」:複製 `toolg/` 與 `package.json` 至 `test/_tmp/<測試檔>/<案>/`,以 `spawn` 指定該夾為 cwd 執行;toolg 本身不為測試改寫(2026-11-02 重驗:測試不直接 import toolg 內之輔助檔驗清空,只經 `toolg/cleanFolder.mjs`、`toolg/gExtractHtml.mjs` 之執行結果)。
- 測試之來源切換(只供分辨力驗證,預設不設):`W_TOOLG_DIR`(unit-buildScripts、unit-exampleNames 改由該資料夾複製 toolg,unit-exampleNames 之結構案例亦讀該資料夾之 gExtractHtml;預設工作區之 `toolg/`)、`W_WORKER_DIR`(unit-workerFuncs 改由該資料夾取 worker 產物,預設 `src/js/`)。
- 有效性證明:修前(HEAD 之 toolg 副本)R-B1/R-B2/R-EXIT 案例須紅、修後綠;R-B3 與兄弟守門以變異(壞產物、吞錯變體)證之。紀錄見 `sgud/exp/experience.md` 與 run02 修正報告。

### 1.4 已知限制(文件化,不修)

- 裸引用解析失敗被 Rollup 當 external,建置以 0 結束而產物載入即壞:屬 w-package-tools(建議書由主控另立一路),本 repo 腳本無法修;本 repo 目前 0 筆此類警告(2026-10-14 整庫實跑)。
- 測試不在發布管線(`script.txt:23` `#npm test`;CI 於 push 後跑):本節之測試只擋開發期回歸。
- jsdoc 列之離開碼(錯誤即 1)由 w-pksupdate 維持不判定(主控 2026-10-14 裁示)。
- `README`、CDN 之字串取代比對不到時靜默不改(現況皆命中)。
- R-B3 不涵蓋「不可複製之輸入呼叫後不殘留 worker、blob URL 已 revoke」:受追蹤之產物為 w-package-tools 1.1.16 所產,此二者至 1.1.18 才修正;發布流程以 1.1.18 重產後可再加嚴。
- 第 4 列以 Windows 檔案占用模擬清空失敗之案例只在 win32 執行;Linux 上可刪除他程序之當前目錄,改以「目標為檔案」涵蓋。
- `cvCasename` 之截斷規則(只取前 4 段)不改(D2 不採:會改 98 個既有範例頁之網址);新範例之 casename 須使前 4 段可區分,撞名由第 11 列攔下。
- 發布後舊網址之內容:撞名時被覆寫之舊檔名於改名後改放其名稱所指之範例(見 1.5),不另設轉址;外部連結若原本指向被覆寫後之內容,內容會改變。部署(`npm run deploy` → `node_modules/w-package-tools/bin/gh-pages.mjs`)先 `git rm -rf .` 再複製 docs,站點與 docs 一致,不殘留已不產製之檔名。
- 第 11 列不預檢檔名之合法字元(Windows 禁用之 `<>:"/\|?*`、結尾點或空白):寫檔失敗時以非 0 結束,但其他範例頁照常寫出(非原子)。2026-10-16 實測 1510 個檔名皆無此類字元、不分大小寫亦無撞名,最長之 `<檔名>.action.json` 為 157 字元。

### 1.5 破壞性變更紀錄

- **2026-10-16 範例改名(D1,使用者 2026-10-15 同意)**:9 組撞名各改「後寫入者」(即原本覆寫成功、占住舊檔名者),舊檔名改回放其名稱所指之先寫入者;9 個舊檔名皆仍存在(內容改變),另新增 9 個檔名。範例頁網址為 `https://yuda-lyu.github.io/w-component-vue/examples/<檔名>.html`。

| 來源(改名處) | 原 kbname/casename → 改為 | 原占用之檔名(改後放) | 新檔名 |
|---|---|---|---|
| `src/AppZoneWTooltip.vue:37` | kbname `'w-popup'` → `'w-tooltip'`(casename `'isolated'` 不變) | `w-popup_isolated`(改放 `AppZoneWPopup.vue:44` 之 popup 範例) | `w-tooltip_isolated` |
| `src/AppZoneWTextSuggest.vue:1109` | `'maxHeight'` → `'border & maxHeight'` | `w-text-suggest_maxHeight`(改放 `:427`) | `w-text-suggest_border_maxHeight` |
| `src/AppZoneWTextSuggest.vue:1129` | `'minWidth & autoFitMinWidth & autoFitMaxWidth'` → `'border & minWidth & autoFitMinWidth & autoFitMaxWidth'` | `w-text-suggest_minWidth_autoFitMinWidth_autoFitMaxWidth`(改放 `:442`) | `w-text-suggest_border_minWidth_autoFitMinWidth_autoFitMaxWidth` |
| `src/AppZoneWTextSuggest.vue:1151` | `'maxWidth & autoFitMinWidth & autoFitMaxWidth'` → `'border & maxWidth & autoFitMinWidth & autoFitMaxWidth'` | `w-text-suggest_maxWidth_autoFitMinWidth_autoFitMaxWidth`(改放 `:459`) | `w-text-suggest_border_maxWidth_autoFitMinWidth_autoFitMaxWidth` |
| `src/AppZoneWTimeminuteRange.vue:624` | `'empty'` → `'border & empty'` | `w-timeminute-range_empty`(改放 `:236`) | `w-timeminute-range_border_empty` |
| `src/AppZoneWTimeminuteRange.vue:644` | `'empty & textEmpty'` → `'border & empty & textEmpty'` | `w-timeminute-range_empty_textEmpty`(改放 `:249`) | `w-timeminute-range_border_empty_textEmpty` |
| `src/AppZoneWGroupChipCheck.vue:477` | `'group & borderColor & borderColorHover & borderColorActive & textColorActive & iconColorActive & backgroundColorActive & no shadowActive'` → `'group & textColorActive & iconColorActive & backgroundColorActive & borderColor & borderColorHover & borderColorActive & no shadowActive'` | `w-group-chip-check_group_borderColor_borderColorHover_borderColorActive`(改放 `:456`) | `w-group-chip-check_group_textColorActive_iconColorActive_backgroundColorActive` |
| `src/AppZoneWGroupChipRadio.vue:476` | 同上之重排 | `w-group-chip-radio_group_borderColor_borderColorHover_borderColorActive`(改放 `:456`) | `w-group-chip-radio_group_textColorActive_iconColorActive_backgroundColorActive` |
| `src/AppZoneWGroupTags.vue:258` | `'suggests & slot suggest & addMode & inputKeyText & addWhenInputByOutside'` → `'suggests & slot suggest & inputKeyText & addWhenInputByOutside & addMode'` | `w-group-tags_suggests_slot suggest_addMode_inputKeyText`(改放 `:235`) | `w-group-tags_suggests_slot suggest_inputKeyText_addWhenInputByOutside` |

- 改名依據:text-suggest、timeminute-range 之 5 個位於該檔後半之 border 變體區(`:shadow="false"`、橘色邊框),同區其他範例皆以 `border & ` 起首,唯此 5 個漏前綴而與前半同名;3 組截斷撞名者以重排使區分之屬性進入前 4 段,屬性清單一字不減。

## 二、計時器相關之測試:以事件同步,不以延時偵測

> 狀態:**生效**(2026-10-29 tm-compvue2;tm-compvue3 修訂 R-T2 為 `onTrace` 拋錯完全靜默,並依 w-package-tools 1.1.21 修訂第一節 R-B2)。規格正本:主控跨套件規格 `計時器相關函數之觀察回調與測試.md`(P1～P7);作法細則:全域技能 role-coder-for-test §8 與其 `references/timer-tests.md`。本節只記本套件之適用範圍、單一擁有者與站點;原則不在此重述。

### 2.1 單一擁有者

- 觀察回調 `opt.onTrace`:wsemi `src/getTrace.mjs`(`getTrace`,wsemi 1.9.30 起;本套件不自寫等價實作)。`v-domresize`(`src/js/domResize.mjs`)把指令值之 `onTrace` 原樣轉交 wsemi `domDetect` 之 opt(`keys` 列有 `onTrace`),事件格式與種類(`check`、`emit`、`skip`、`inline`)見 wsemi `domDetect` 之 JSDoc。視窗事件為視窗 resize 之同步派發,不產生觀察事件。
- 測試紀錄器:`test/tools/traceKit.mjs`(`mkTrace`、`count`;複製自 wsemi 之 `test/tools`,未改;防懸置上限用模組載入時保存之真實計時器)。
- 負載試驗執行器:`test/tools/loadTrial.mjs`、`test/tools/loadPreload.mjs`(複製自 wsemi,未改;不跨套件引用路徑)。

### 2.2 規則

- **R-T1(P1、P2)** 以延時同步者改等被測物之事件或可觀察條件,斷言語意(事件內容、最終狀態),不斷言「X 毫秒內恰 N 次」。`unit-domResize`:等 `emit` 事件(`emit` 於派發給指令之前同步通知,續行於其後之 microtask,故續行時指令已轉發完畢);量測與是否判定為變化(`check` 事件)為 `fireRO` 內同步完成,「未發出」直接以 `check` 之 `changed:false` 斷言。
- **R-T2(P3、P4)** `v-domresize` 之 `onTrace` 為選用之對外 API(JSDoc 已述):未給時行為同前;回調之拋錯與回傳值(含 rejection)一律忽略且**完全靜默**(不影響偵測、不產生任何 console 輸出;wsemi `getTrace` 為單一擁有者,2026-10-29 主控裁示,規格 P4):`createDetectDirective` 之選用參數 `quietKeys`(預設空,其他指令不變)列出之函數設定鍵,其拋錯不依「函數設定拋錯時每綁定每鍵 `console.error` 一次」之通則提示,仍交回偵測器(由 `getTrace` 忽略),`domResize` 傳 `quietKeys: ['onTrace']`;同 `getSize`、`getBase` 一律呼叫最新指令值中之同名函數;有無 `onTrace` 之改變(由無到有、由有到無)重建偵測器(`getTrace` 於建立時決定有無回調)。五種回調(未傳、紀錄器、拋錯、回傳 rejection、非函數)結果須相同、無未處理之 rejection 且無 console 輸出(error、warn、log、info、debug);事件凍結、`this` 為 undefined。其餘三個偵測類指令(`v-dommutation`、`v-domstable`、`v-domvisible`)不轉交 `onTrace`:可擴充,未做(無測試需要)。
- **R-T3** 占用類測試(`unit-buildScripts` 之 `lock`)之就緒不等 `sleep(500)`:Windows 子行程以 `sub` 為工作目錄(行程建立時即占用),啟動後輸出標記,父行程見到標記才算就緒(`lk.ready`);其他平台同步完成。暫時性占用案不以計時器與清空腳本之啟動時間賽跑:清空腳本(非同步子行程)載入 `watch-fs.mjs` 包覆 `fs.rmSync` 等刪除類函數,首次因占用(EBUSY、EPERM、ENOTEMPTY、EACCES)而失敗時同步輸出標記 `FS-BUSY`,父行程見到標記才釋放占用,其後之重試須成功,並斷言確有經過占用(`o.busy`)。
- **R-T4** 「呼叫後不殘留 worker」(R-B3)不等 `waitForTimeout(300)`:以 `page.on('worker')` 收集呼叫所建立之 worker 與其 `close` 事件,全部 `close` 後才斷言 `page.workers()` 為 0;防懸置上限(30 秒)用真實計時器,逾時即判殘留。
- **R-T5** 否定斷言才可用短暫觀察窗:本套件 `unit-domResize` 之否定斷言皆改為同步可判(`check` 事件、`listeners` 數)或以 `setImmediate` 屏障(microtask 排定者必於其前執行,與負載無關);不以重試掩蓋、不只加大 timeout。
- **R-T6** 每個改寫附變異證據並對照舊測試;負載試驗(8 壓力行程、事件迴圈阻塞 400:1000、重度阻塞 1500:3000 各 ≥5 次,前後同批同次數,`quiet-run --lock-exclusive`,結束以 PID 回驗壓力行程)為穩定之判準。紀錄見 `sgud/exp/experience.md` 與 tm-compvue2 修正報告。

### 2.3 站點全集與盤點指令

- 盤點(本套件非 e2e 層):`rg -n "sleep\(|waitForTimeout|setTimeout" test/unit-*.test.mjs test/tools/buildSandbox.mjs`。
- 已事件化:`unit-domResize` 11 案(原 `sleep(10)` 後斷言)、`unit-buildScripts` 占用 4 案(第 4 列 dist 持續占用、第 4 列暫時占用、第 11 列 test-html 占用、第 11 列 test-action 占用;原 `sleep(500)`;2026-11-02 依 dspec〈自有套件之發布與建置腳本〉撤 `cleanFolderStrict` 後,原直驅該包裝之持續占用、暫時占用 2 案改為經 `toolg/cleanFolder.mjs` 執行,原第 4 列 dist 占用案併入持續占用案)、`unit-workerFuncs` 每案(原 `waitForTimeout(300)`)。
- 刻意不動:`unit-createDetectDirective` 之 `tick`(`setTimeout 0` 作 macrotask 屏障,等 microtask 排定之重新比較;順序由事件迴圈決定,與負載無關);`test/e2e-*.test.mjs` 與 `test/tools/e2e-*.mjs` 之等待(含 `e2e-hover` 2 案,批 E 另案)。

### 2.4 規則 → 測試

| 規則 | 測試檔 | 案例 |
|---|---|---|
| R-T1 | `test/unit-domResize.test.mjs` | `domResize` 11 案(轉發 dom 事件與方向、視窗事件不帶方向 3 案、容許誤差內之軸、`toleranceBounce`、視窗尺寸、解除後不轉發、無處理器僅警告、`event: 'resize'`、停用後啟用、`refreshKey`) |
| R-T2 | 同上 | `domResize onTrace` 3 案(轉交與凍結／無接收者／事件內容、五種回調形態〔含拋錯案斷言無 console 輸出〕、最新 `onTrace` 不重建與有無之改變重建) |
| R-T2(`quietKeys`) | `test/unit-createDetectDirective.test.mjs` | 列於 `quietKeys` 之鍵拋錯不提示但仍交回、其他函數設定鍵照舊每鍵提示一次 |
| R-T3 | `test/unit-buildScripts.test.mjs` | 第 4 列 `toolg/cleanFolder.mjs` 持續占用、暫時占用;第 11 列 test-html、test-action 占用 |
| R-T4 | `test/unit-workerFuncs.test.mjs` | 每案「呼叫後無殘留 worker」 |

### 2.5 已知限制(文件化)

- (已處置,2026-11-02 依 dspec〈自有套件之發布與建置腳本〉)原 `toolg/cleanFolderStrict.mjs`(2026-10-14 修正輪自創之包裝)及據以立之 R-B2「本層」規則已撤除;清空一律直接呼叫 w-package-tools 之 `cleanFolder`(R-B2)。原直驅該包裝之測試案「目標不存在且無法建立(上層為檔案)」不再保留:toolg 腳本之清空目標皆為 cwd 相對路徑,本套件之測試造不出「上層為檔案」,該形狀由 w-package-tools 自身測試(`unit-cleanFolder`、`unit-wsemipContract`)負責。
- 本節未涵蓋 `e2e-*` 檔之等待站點(批 E)。

## 三、有過場動畫之組件於 DOM 提供可偵測之 `state` 屬性

> 狀態:**生效**(2026-10-31 cv29;來源:Gitea #29〔下游使用端提出,使用者轉交〕,建議書範圍:WDialog、buildPopper 浮層、WListExpandItem、WGroupTags、WGroupDragdrop)。要求:**只新增屬性**,外觀、動畫時間與互動不變。語彙比照 `WDrawer`(根節點 `state`)。報告:主控任務紀錄之 `cv29-修正報告.md`。

### 3.1 單一擁有者與站點全集

- 落定邏輯單一擁有者:`src/js/createTransitionState.mjs`(`createTransitionState`)。`WDrawer` 於本規則前已自帶一份(`settleState`,以 `transitionend` 為主、逾時兜底),**未收斂**(不在本輪範圍,收斂須驗證其既有行為不變)。
- 站點(盤點:`rg -n "createTransitionState" src`):

| 組件 | 帶 `state` 之元素 | 值 | 過場來源(受追蹤元素) |
|---|---|---|---|
| WDialog | 根節點 | `hidden`、`opening`、`opened`、`resizing` | 遮罩 `divOverlay` 與彈窗 `divPanel` 自身之過場 |
| WTooltip(WPopup 包它;WTextSelect、WTextSuggest、WTimeday、WColorSelect 以其為基礎者一併;**WSlider 提示不在內**:自建 `.WPopperFix` 以 `createPopper` 直接建立、`v-show` 顯示、無過場,不經 `buildPopper`,故無 `state`,建議書 §2 假設其一併生效不成立) | `.WPopperFix`(teleport 至 body) | `hidden`、`opening`、`opened` | `.WPopperFix` 之內層內容(第一個子元素)自身之 opacity/transform 過場(`buildPopper.mjs` `displayPopper`) |
| WListExpandItem | 根節點 | `collapsed`、`expanding`、`expanded`、`collapsing` | `.ct`(`ref="ct"`)自身之 height/opacity 過場 0.5s |
| WGroupTags、WGroupDragdrop | 根節點 | `idle`、`moving` | 各項目(`.WGroupTags-Trans`、`.WGroupDragdrop-Trans`)自身之位移過場 0.5s,加 transition-group 之進出場(以 `@before-enter` 等鉤子占位) |

### 3.2 規則

- **R-S1(值與轉換時點)** 過渡態在**引起它的資料改變之同一個 tick** 寫入(先於瀏覽器開始過場),故觸發操作後立即讀 `state` 即為過渡態:WDialog `showPanel()` → `opening`;已 `opened` 時 `useWidth`/`useHeight`/`useBorder` 之合併字串(`changeSize`)改變 → `resizing`;WTooltip `displayPopper` 顯示 → `opening`;WListExpandItem `active` 改變 → `expanding`/`collapsing`;WGroupTags/WGroupDragdrop 之 key 序列(`changeKeys`)改變 → `moving`。終態僅在落定條件成立時寫入(R-S3)。
- **R-S2(無過場者直接為終態)** 初始渲染無過場:WListExpandItem 依 `active` 為 `expanded`/`collapsed`,WGroupTags/WGroupDragdrop 為 `idle`(以掛載當下之 key 序列為基準,不因初始 `itemsTrans` 寫入而進入 `moving`)。**關閉無過場者不使用 `hiding`**:WDialog 關閉(`v-if` 移除)與浮層隱藏(內層 `v-if`、外層 `v-show`)皆直接 `hidden`(2026-10-31 實測:關閉時無任何 transition 事件,7ms 內移除)。若要有 `hiding` 須先加關閉過場,屬行為變更,須使用者裁示。
- **R-S3(落定)** 終態於「受追蹤元素自身之 CSS transition 皆結束(含尚未開始者,以 `getAnimations()` 判斷)且無占位」時寫入:①主要訊號:容器收到受追蹤元素**自身**之 `transitionend`/`transitioncancel`(子孫元素之過場不計)且此時已無進行中之過場;②後備:`begin` 後經 `nominalMs + marginMs(300)` 仍未落定(事件未觸發之高負載,或根本無過場被觸發)→ 若仍有進行中之過場則每 50ms 重查,結束即落定,上限 `capMs(3000)` 後強制落定。故 `state` 必定落定。重複觸發以 token 作廢前次等待。
- **R-S4(只新增屬性)** 不得為了 `state` 改動既有 CSS、動畫時間、計時器、事件或互動。允許之附帶改動:`ref`(WListExpandItem 之 `ref="ct"`)、`created`/`mounted`/`beforeDestroy`/`watch`/`computed`(`changeSize`、`changeKeys`)、`<transition-group>` 之 `@before-enter` 等鉤子(僅 `before-enter`、`after-enter`、`enter-cancelled`、`before-leave`、`after-leave`、`leave-cancelled`;**不得綁 `@enter`、`@leave`**:Vue 依其形參個數判斷是否由使用者控制結束)。
- **R-S5(不納入)** WDialog 強制模式(`isModal`)點擊外部之振動提示動畫(兩段式 100ms+100ms 暫態)不納入 `state`;WDialog 全螢幕時因視窗尺寸改變致面板跟著過場(`changeSize` 字串不變,不進 `resizing`)不納入;WListExpandItem 展開後內容尺寸改變經 `resizeContent`→`setHeightContent` 重設高度之過場不納入(巢狀展開之外層屬此);WTooltip/WPopup 之 `.WPopperFix` 位置由 popper.js 在內容尺寸改變時重算(`updatePopper`)之位移不納入(非過場)。
- **R-S7(無過場可等時落定偏晚)** `transitionTime` 趨近 0、祖先 `display:none` 內之 WListExpandItem、末端新增之標籤(僅 Vue 進場計時器 501ms)等無 CSS 過場可等者,過渡態停留至逾時後備(約 `nominalMs + 300ms`,最長至 `capMs`)才落定,不是卡死;下游對過渡態斷言有時限者須知悉。
- **R-S8(輸入容忍)** `changeKeys` 對 `value` 為 `null` 容忍(`Array.isArray` 守門),不得因新增 `state` 使修前靜默容忍之輸入(`value=null`)新增 console 錯誤。
- **R-S6(buildPopper 契約;2026-11-01 cv37 修訂,來源 Gitea #37)** `state` 由 `buildPopper` 擁有(值之歸屬,非向下相容補丁),呼叫端宣告與否皆可運作:
  - 初值與每次變更皆由 `buildPopper` 決定:建構時即為 `hidden`,之後只經過場追蹤器之 `setState`(`opening`、`opened`、`hidden`,語彙與時機同 R-S1～R-S3,不變)。
  - 取值:回傳物件之 `ev.getState()`。變更訊號:`'state'` 事件,`ev.on('state', (s)=>{})` 與 `vo.$emit('state', s)` 雙發(同 `placement-change`、`resize`、`show`、`hide` 之慣例);建構時之初值不發、同值不重複發;`ev.on` 之監聽器拋錯由 `buildPopper` 攔下並 `console.error`,不得中斷過場追蹤器(`ev` 為 eventemitter3,監聽器拋錯會外拋,而 `setState` 在追蹤器 `begin`/`settle` 內呼叫,外拋會使 `state` 停在過渡態且後備計時器不排程)。
  - `vo` 已宣告 `state`(`haskey(vo, 'state')`)時,建構時與每次變更同步寫入 `vo.state` 供其樣板綁定(建構時校正宣告為 `undefined` 或非語彙值者為 `hidden`);未宣告時略過寫入、不拋錯、不新增該鍵。寫入為單向輸出,以 `getState()` 為準(外部改寫 `vo.state` 不影響之,下次變更時被覆寫)。
  - `_keys`(必填鍵)不含 `state`;其餘 11 鍵(`mode`、`mmkey`、`keyShow` 所指鍵、`triggerWidth`、`placement`、`placementDistX`、`placementDistY`、`transitionTime`、`isolated`、`editable`、`contentStyle`)缺少時仍拋 `invalid vo.<key>`。
  - 使用者:`WTooltip`(本套件唯一;仍宣告 `state` 供樣板 `:state` 綁定至 `.WPopperFix`);下游 w-vditor-vue 1.0.24 同(宣告 `state: 'hidden'` 並綁定,行為不變)。
  - **不採「由 `buildPopper` 直接於 `.WPopperFix` 設 `state` 屬性」(建議 4)**:①`buildPopper` 對 DOM 只讀,對外輸出一律寫入 `vo` 之資料(`contentStyle`、`triggerWidth`、`state`),由呼叫端樣板綁定,直接 `setAttribute` 會破壞此邊界;②`.WPopperFix` 為呼叫端樣板擁有之節點(class、style、`v-show`、指令),`buildPopper` 僅持有取節點之函數、無法得知節點是否被重建(`<Teleport>` 重新掛載、熱更新、呼叫端 `v-if`),重建後屬性靜默消失而樣板綁定則每次建立皆會套用;③`funGetDivContent` 可回 `null`(`buildPopper` 全程以 `isEle` 守門),不保證建構時節點已存在,初值須另在節點出現時補寫;④與呼叫端既有 `:state` 綁定並存即雙寫入者,且同步 `setAttribute` 早於 Vue 渲染一個 tick,改變 `.WPopperFix[state]` 之時機(R-S1 要求不變)。

### 3.3 規則 → 測試

| 規則 | 測試檔 | 案例 |
|---|---|---|
| R-S3(追蹤器) | `test/unit-createTransitionState.test.mjs`(真瀏覽器頁內合成元素) | 事件為主且先過渡態後終態、事件被攔時逾時後備、無過場時逾時、後備時仍有過場則等其結束、子孫過場不計、`display:none` 取消亦落定、`stop`/重複 `begin` 作廢、`hold`/`release`、已離開 DOM 之占位視為釋放、`destroy` 後不寫入、設定檢查 |
| R-S6(buildPopper 契約) | `test/unit-buildPopper.test.mjs`(真瀏覽器頁內以普通物件模擬 `vo`、真 DOM 與真 popper.js;入口 `test/tools/e2e-entry-buildPopper.mjs`) | 未宣告 `state` 不拋錯且不新增該鍵、宣告為 `undefined`/非語彙值/`hidden` 時建構後為 `hidden`、回傳物件原有函數鍵不減並新增 `getState`、建構時不發訊號、開啟與關閉依序 `opening`/`opened`/`hidden`(`ev.on` 與 `vo.$emit` 各一次,訊號當下 `getState()` 已為新值,宣告與否皆然)、`opening` 時內層內容尚在過場而 `opened` 時已到終值、開→關→再開各發一次、已宣告時 `vo.state` 寫入序列、外部改寫 `vo.state` 不影響 `getState`、開啟中即關閉為 `opening`/`hidden` 且其後不出現 `opened`、監聽器拋錯不中斷追蹤且錯誤以 `console.error` 呈現、其餘 11 個必填鍵缺少時仍拋 `invalid vo.<key>` |
| R-S1、R-S2、R-S3(組件) | `test/e2e-transitionState.test.mjs` | WDialog 開啟/最大化/還原/關閉(不經 hiding)/初始即顯示/事件被攔/CPU 降速 20 倍;浮層(WTextSelect、WPopup、WTooltip〔`transitionTime=800`〕)開啟與關閉、事件被攔、開啟中即關閉;WListExpandItem 展開收合、初始 `active`、事件被攔;WGroupTags、WGroupDragdrop 初始 `idle`、末端新增、刪除中間、換序、假時鐘下進場計時器結束即落定(證 `hold` 接線)、事件被攔 |

- 斷言口徑(皆為建議書〈驗證建議〉之翻譯):①state 序列(過渡態出現、順序正確、關閉無 hiding);②過渡態期間箱體仍在變動(確有過場可等,避免空過);③終態**出現當下**之箱體即為終值,且其後每一幀箱體不變(終態後以 700ms 觀察窗,屬否定斷言);④事件未觸發(以 window 捕獲階段攔下 `transitionend`/`transitioncancel`)時仍落定。
- 分辨力驗證用之來源切換:`W_SRC_DIR`(unit-createTransitionState、unit-buildPopper、e2e-transitionState 改由該資料夾之 src 打包,預設工作區 `src`;測試入口以 `@src/` 引用,別名由 `test/tools/e2e-setup.mjs` 之 `bundleEntry(name, entry, { srcDir })` 提供)。
- 有效性證明(2026-10-31 cv29 實測):修前(HEAD 之 src;當時測試為 43 案之版本,之後僅加 2 案)0 綠、31 紅(單元測試因缺 `createTransitionState` 而 `before all` 失敗計 1,e2e 30 案全紅);變異 M1～M17 各至少 1 案轉紅(M1 移除逾時後備 9、M2 提早設終態 34、M3 事件到達不查進行中之過場 4、M4 後備不查進行中之過場 2、M5 不限定自身事件 1、M6 `hold` 無作用 3、M7 無 `resizing` 3、M8 浮層不經 `opening` 6、M9 無 `moving` 12、M10 展開終態寫錯 2、M11 無 `collapsing` 2、M12 WDialog 不經 `opening` 5、M13 不監聽 `transitioncancel` 1、M14 不剔除離開 DOM 之占位 1、M15 `changeKeys` 不容忍 null 1、M16 WDialog 關閉不設 `hidden` 1、M17 浮層隱藏不設 `hidden` 4)。變異腳本與副本為暫存(`./tmp/cv29/variants.mjs`,結案已清);要重做時以 `W_SRC_DIR` 指向改動過的 src 副本。未能分辨者:WDialog `mounted` 內之 `ts.attach()`(缺它時初始即顯示者由後備落定,結果同,僅慢)。
- 有效性證明(2026-11-01 cv37 實測,R-S6):`unit-buildPopper` 15 案;修前(HEAD 之 src)1 綠、14 紅(唯一綠者為「建構時不發訊號」,修前本就不發,其分辨力由 M8 證);變異 M1～M15 各至少 1 案轉紅(M1 `_keys` 加回 `state` 7、M2 建構時不寫初值 5、M3 不發 `ev.emit` 9、M4 不發 `vo.$emit` 3、M5 `getState` 恆回 `hidden` 3、M6 移除 `haskey` 守門 1、M7 移除 `ev.emit` 外層 try/catch 1、M8 恆視為有變更 4、M9 先發訊號後才更新內部值 2、M10 建構時不校正非語彙值 4、M11 無 `getState` 13、M12 `_keys` 移除 `contentStyle` 1、M13 關閉寫成 `hiding` 7、M14 終態寫成 `open` 7、M15 僅宣告 `state` 時發訊號 5)。變異腳本與副本為暫存(`./tmp/cv37/runVariants.mjs`,結案已清);要重做時以 `W_SRC_DIR` 指向改動過的 src 副本。

### 3.4 改動範圍 → e2e 檔對照表

| 改動範圍 | 須跑之測試檔 |
|---|---|
| `src/js/createTransitionState.mjs` | `unit-createTransitionState`、`e2e-transitionState` |
| `src/js/buildPopper.mjs`、`WTooltip.vue`、`WPopup.vue` | `unit-buildPopper`、`unit-buildPopperTrigger`、`e2e-transitionState`、`e2e-hover`(WButtonCircle 提示框)、`e2e-tooltipTouch`、`e2e-tooltipKeyboard`(第十一節;觸發層之 `triggerTabindex`、事件綁定、Esc、觸控、外框)、`e2e-dialogKeyboard`(`Esc` 註冊表與 WDialog 共用) |
| `src/js/popupKeyboardFocus.mjs`、`WPopup.vue`(鍵盤開啟之焦點) | `unit-popupKeyboardFocus`、`e2e-popupKeyboardFocus`、`e2e-dialogKeyboard`(對話框焦點處理同檔)、`e2e-tooltipKeyboard`(第十二節) |
| `src/js/evKeydownActivate.mjs`、`WCheckbox.vue`、`WImageCascading.vue`、`WImageViewer.vue`、`WButtonCircle.vue`、`WShellEllipse.vue`、`WTreeIconCheckbox.vue`、`WTreeIconToggle.vue`、`WTextSuggestCore.vue`(啟動鍵與焦點輪廓) | `unit-evKeydownActivate`、`e2e-keyboardActivation`、`e2e-buttonChipKeyboard`(共用啟動鍵模組;第十二節) |
| `WButtonChip.vue`(停駐點、啟動鍵、焦點輪廓、拖曳) | `e2e-buttonChipKeyboard`、`e2e-tooltipKeyboard`、`e2e-transitionState`(WGroupTags 以 WButtonChip 組成;第十二節) |
| 以 WTooltip、WPopup 為底之元件的 `triggerTabindex` 傳入(`WButtonCircle.vue`、`WButtonChip.vue`、`WTextSuggestCore.vue`)與 `WShellEllipse.vue` 之停駐點 | `e2e-tooltipKeyboard`(各組件 Tab 停駐點表與真 Tab 序)、`e2e-hover`、`e2e-tooltipTouch`(WButtonCircle 觸控) |
| `WDialog.vue` | `e2e-transitionState`、`e2e-hover`(WDialog 標題列儲存鈕)、`e2e-dialogKeyboard`(第十二節) |
| `WListExpandItem.vue`、`WGroupTags.vue`、`WGroupDragdrop.vue` | `e2e-transitionState` |
| 偵測類指令(`domResize`、`domMutation`、`domStable`、`domVisible`、`createDetectDirective`) | `e2e-domDirectives`、`e2e-hiddenMeasure`、相關 `unit-*` |
| `test/tools/e2e-setup.mjs`(共用層) | 所有 `e2e-*` 與 `unit-createTransitionState`、`unit-buildPopper`、`unit-buildPopperTrigger`、`unit-popupKeyboardFocus`、`unit-workerFuncs`、`unit-timedayWeekday`、`unit-launchWiring`(啟動點改動時) |
| `WButtonCircle.vue`、`WTreeIconToggle.vue` | `e2e-hover` |
| `WExplorer.vue`(`convertItems` 之錯誤處理) | `e2e-explorerError` |
| `WTimedayCore.vue`(日曆核心;`WTimeday`、`WTimedayRange(Core)`、`WTimeminute(Core)`、`WTimeminuteRange(Core)` 共用)、`WTimeday.vue` | `e2e-timeday`、`unit-timedayWeekday` |
| `src/js/verifyInputValue.mjs`、`WTextCore.vue`、`WTextIntCore.vue`、`WText.vue`、`WTextInt.vue` | `unit-verifyInputValue`、`e2e-textVerify` |
| `src/js/isPropUnchanged.mjs`(尚無元件呼叫,無須跑 e2e) | `unit-isPropUnchanged` |
| `src/js/cvCellText.mjs`、`pickRowsByKeys.mjs`、`autoComparator.mjs`、`filterRowsByAll.mjs`(尚無元件呼叫,無須跑 e2e) | 各自同名之 `unit-cvCellText`、`unit-pickRowsByKeys`、`unit-autoComparator`、`unit-filterRowsByAll` |

### 3.5 已知限制(文件化)

- 建議書範圍外、含 `transition: all 0.3s` 且於屬性改變時改變版面之組件(`WPanelAvatar`、`WPanelBulge`、`WGroupBaggage` 等)**未盤點,未提供 `state`**;`WDrawer` 之實作未收斂至 `createTransitionState`。
- WGroupTags/WGroupDragdrop 之 `moving` 為保守語意:末端新增時他項雖不動,仍至進場完成(約 0.5s)才 `idle`。
- 拖放(`v-domdragdrop`)換序之 e2e 以頁面按鈕改 `value` 代替真拖放(拖放最終亦經 `input` 事件改 `value`,走同一條 `changeKeys` 路徑);真拖放未另行驗證。
- 逾時後備之 `marginMs=300`、`capMs=3000` 為經驗值(比照 `WDrawer` 之 `sec+1000`、3000ms),未依機器效能調整。

## 四、測試用瀏覽器之啟動:一律經 w-playwright

> 狀態:**生效**(2026-11-13 pm-cv,排程第 442 項遷移輪;來源:w-playwright 設計報告〈逐包遷移表〉、w-playwright 帳本 R-PW-ONLY／R-PW-WIRING)。緣由:Chromium 系瀏覽器(真 Chrome、完整 Chromium、Edge,153 起)於 Windows 每啟動一個新根行程即以錯誤密碼呼叫一次 `LogonUser`,10 分鐘內 10 次鎖住目前使用者帳號;w-playwright 於每次啟動合併出恰一串 `--disable-features`(Playwright 預設＋`AutofillAiWalletPrivatePasses`＋呼叫端自給者)並統一 Playwright 版本(`playwright-core` 精確 1.64.1)。

### 4.1 單一擁有者與啟動點全集

- 擁有者:w-playwright(`devDependencies` `^1.0.1`;安裝後 `node_modules/w-playwright/package.json` 之 `version` 為 1.0.1)。本套件 `package.json` 不宣告 `playwright`／`playwright-core`。
- 啟動點:`test/tools/e2e-setup.mjs` 之 `launchBrowser`(**唯一**;需瀏覽器之 `e2e-*`、`unit-*` 測試檔皆經此出口,以 `git grep -l launchBrowser -- test` 列出,2026-12-18 為 22 個測試檔〔另 `test/tools/` 之出口本身與 `runLaunchBrowserMissing.mjs`〕)。本套件 `src/`、`toolg/` 無啟動點(dist 不含 playwright)。盤點:`rg -n "wpw\.(launchChromium|launchChromiumPersistent)\(" src test toolg`(應只命中 `test/tools/e2e-setup.mjs`)。

### 4.2 規則

- **R-PW-ONLY**:`src`、`test`、`toolg` 之 `.mjs`／`.js`(含動態 import、`require`)不得引用 `playwright`／`playwright-core`;`package.json` 不得宣告兩者。盤點指令(命中數須為 0;防空集合以 w-playwright 之 `src/_pw.mjs` 必命中):`rg -n --glob '*.{mjs,js}' --glob '!**/node_modules/**' --glob '!**/dist/**' "(from\s+|import\(\s*|require\(\s*)['\"\`]playwright(-core)?['\"\`/]" .` 與 `rg -n --glob '**/package.json' --glob '!**/node_modules/**' "\"playwright(-core)?\"\s*:" .`。
- **R-PW-AUTO**:`launchBrowser` 傳 `autoInstall: true`(缺 Playwright 指定版本之受管瀏覽器時首次啟動下載一次,與改前 w-package-tools-e2e 之行為一致);不傳 `installDeps`(Linux 缺系統相依時不自動安裝,見 4.4)。受管瀏覽器亦可先以 `wpw.ensureChromium()` 取得;不用 `npx playwright install`;離線以 `PLAYWRIGHT_BROWSERS_PATH`(載入前設定)。
- **R-PW-WIRING**:啟動點送出之選項含守門(`args` 最後一個元素為恰一串之 `--disable-features`,含 `AutofillAiWalletPrivatePasses` 與 Playwright 預設),以 `wpw.setBrowserTypeForTest` 斷言且**斷言替身呼叫次數 >0**;至少一案以替身之 `next()` 走真路徑。
- **R-PW-HEADLESS**:本套件測試只啟動 Playwright 受管之 headless shell(`headless: true`、無通道;不觸發 Chromium 之登入呼叫);每案新啟瀏覽器(`beforeEach`)為案例隔離所需,不共用。**若日後測試改啟動真 Chrome、Edge 或完整 Chromium**(`channel`、`headless: false`),須改為每檔最多啟動一次(`before` 起、`after` 關,案例各開 `newContext()`),以 `findSystemChrome` 判可用性(不以真啟動探測),並於跑前後讀錯誤密碼次數。

### 4.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-PW-WIRING | `unit-launchWiring` A | 替身收到之選項:恰一串 `--disable-features` 居末、含守門功能與 Playwright 預設、`headless: true` 保留、自用鍵 `autoInstall` 不轉傳;替身呼叫次數 =1 |
| R-PW-WIRING(真路徑) | `unit-launchWiring` B | 替身以 `next()` 走真路徑,啟動 headless shell、載入頁面、關閉;選項同樣含守門 |
| R-PW-AUTO | `unit-launchWiring` C | 子行程以空的 `PLAYWRIGHT_BROWSERS_PATH` 與無人監聽之 `PLAYWRIGHT_DOWNLOAD_HOST` 呼叫 `launchBrowser`:拒絕碼 `E_INSTALL`(走了安裝;未給 `autoInstall` 則為 `E_BROWSER_MISSING`);不下載、不啟動瀏覽器 |
| R-PW-ONLY | (盤點指令,非自動化測試) | 遷移輪與每次改動啟動點時執行,命中須為 0 |

- 有效性(2026-11-13 pm-cv 實測):`unit-launchWiring` 對改前之 `e2e-setup.mjs`(經 w-package-tools-e2e 直接用 `playwright`)3 案全紅(替身呼叫 0 次、無 `E_INSTALL`);變異:移除 `autoInstall` → C 紅(`E_BROWSER_MISSING`),`headless: false` → A 紅。

### 4.4 已知限制(文件化)

- Linux:改前 `launchChromiumCore` 於缺系統相依時先執行 `install-deps`;現 `launchBrowser` 不傳 `installDeps`(設計 §5.1 本套件列為 `autoInstall: true` 而已),Linux 缺相依時須手動 `ensureChromium({ installDeps: true })`。本套件之測試於 Windows 開發。
- `package.json` 仍列 devDependency `w-package-tools-e2e`,本套件已不使用(原只用其 `launchChromium`);其移除屬連動(該套件改版移除 `launchChromium` 與 `playwright` 依賴)之範圍,待主控裁示。

## 五、WExplorer 轉換 items 失敗之錯誤處理:以 `error` 事件交給父元件

> 狀態:**生效**(2026-11-14 wexp430,排程第 430 項第二批之下游調整;未發布)。來源:wsemi 1.9.60 起 `filepathToTree` 遇無效項目、重複路徑、資料夾與檔案同名、路徑段含分隔符號時拋出明確錯誤(訊息為固定詞彙加第幾個項目,不含路徑);使用者 2026-11-14 裁定:元件層發出 `error` 事件,父元件未接收時才 `console.error` 一行。原行為為 `.catch(console.log)` 靜默吞掉。

### 5.1 單一擁有者與站點全集

- 擁有者:`src/components/WExplorer.vue` 之 `convertItems`(本套件唯一呼叫 `filepathToTree` 之元件)。盤點:`rg -n "filepathToTree" src`(命中:`WExplorer.vue` 之 import 與 `convertItems`,另 `src/js/filepathToTreeWk.mjs` 為 worker 包裝,`WExplorer.vue` 內僅留註解,未使用)。
- 慣例沿用:`WGroupTags`、`WTextInt`、`WTextIntCore` 以 `$emit('error', …)` 交給父元件。

### 5.2 規則

- **R-EXP-EMIT**:`convertItems` 之 `core()` 失敗(`filepathToTree` 拋錯,及 `core()` 內其餘拋錯)一律 `vo.$emit('error', err)`,帶出原 Error 物件(不改寫、不包裝);無論父元件是否監聽皆 emit。
- **R-EXP-CONSOLE**:父元件未監聽 `error`(Vue 2:`vo.$listeners.error` 不存在)時,另以 `console.error` 輸出**恰一行** `WExplorer: <err.message>`(`err` 非 Error 時輸出 `String(err)`);已監聽時不輸出,避免重複。理由:錯誤不得被靜默吞掉。
- **R-EXP-ASYNC**:emit 與 `console.error` 只在 `core().catch` 內執行:`convertItems` 由 computed `changeItems` 於渲染時呼叫,不得於渲染期間同步 emit(父層 handler 若改響應式資料會在渲染中觸發重繪)。
- **R-EXP-VALID**:資料有效時不發 `error`、不輸出 `console.error`,畫面與行為同改前。
- **R-EXP-KEEP**:失敗時不清空畫面,維持上一次成功轉換之結果(`itemsTrans`、`treeItemsFolder`、`treeItems`、`kpPath` 之寫入在 `filepathToTree` 成功之後);之後 `items` 改回有效即照常重建,不再有新的 `error`。此為既有行為,JSDoc `@vue-event error` 已載明。

### 5.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-EXP-VALID | `e2e-explorerError`「資料有效時行為不變」2 案 | 有/無監聽 `error`:渲染出資料夾名 `data`、`errors` 0 筆、無 `WExplorer: ` 開頭之 `console.error`、無 pageerror |
| R-EXP-EMIT、R-EXP-CONSOLE(已監聽) | 同檔「轉換失敗: 父元件有監聽error」5 案 | 路徑重複、資料夾與檔案同名、項目缺 `type`、路徑段含 `❯`、項目非物件各一:恰 1 次 `error`、為 `Error` 實例、message 符合 `^invalid fps\[\d+\]`、不含路徑特有字串、無 `console.error`、無 pageerror |
| R-EXP-EMIT、R-EXP-CONSOLE(未監聽)、R-EXP-ASYNC | 同檔「轉換失敗: 父元件未監聽error」5 案 | 同上 5 種輸入:`WExplorer: ` 開頭之 `console.error` 恰 1 行、單行、符合 `^WExplorer: invalid fps\[\d+\]`、不含路徑特有字串、無 pageerror |
| R-EXP-KEEP | 同檔「資料更新」1 案 | 有效 → 無效(恰 1 次 `error`,畫面仍含上一份之 `data`)→ 另一份有效(渲染出 `other`,`error` 仍 1 次,無 `console.error`) |

- 測試頁 `test/tools/e2e-entry-explorerError.mjs`;`e2e-explorerError` 之 `E2E_SRC_DIR` 環境變數可指向修前或變異副本之 `src`(分辨力驗證用,預設工作區 `src`)。
- 有效性證明(2026-11-14 wexp430 實測):修前(HEAD 之 `src`,`git archive` 副本)2 綠(資料有效之兩案,行為本就不變)11 紅;變異:M1 移除 `$emit` → 6 紅(已監聽 5 案 + 資料更新案);M2 恆輸出 `console.error` → 6 紅(已監聽 5 案 + 資料更新案);M3 `console.error` 改 `console.log` → 5 紅(未監聽 5 案)。

### 5.4 已知限制(文件化)

- `core()` 內 `showTreeFirstFolder` 之拋錯亦走同一個 `.catch`,同樣以 `error` 事件發出(不另分流)。
- `error` 事件只帶 Error 物件,不另帶項目索引欄位;索引在 message 內(如 `invalid fps[2].path: …`)。
- 同檔 `triggerClickTreeFolderById` 之 `console.log('invalid id', id)` 屬呼叫端傳入無效 id 之防呆,非轉換失敗,不屬本節,未改。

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
- `WTimedayRange`、`WTimeminute` 系列未另寫 e2e:其日曆即本核心;值之串接(日字串併時間)不在本節範圍。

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
- `WColorSelectInput` 給 `WText` 傳 `funVerify` 但未給 `type='custom'`,該函數從未被呼叫(改前即如此,未改)。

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

## 九、重疊切換或更新以最後一次為準:async 狀態函式於 await 之後比對代號

> 狀態:**生效**(2026-12-14;2.5.104 起,`WPanelScrollyCore` 為 2.5.105 起)。起因:`WDrawer` 於掛載後隨即改 `value`(`true` 隨即 `false`),首次渲染時 `toggleValue` 須等 `$el`,較早之 `true` 後到而覆寫較晚之 `false`,終態為開啟(浮動遮罩在、抽屜在可視範圍)。同類盤點後,另有 4 處同形且可重現者一併以同款最小修正(9.1)。`WPanelScrollyCore` 因首次渲染時元件自發 emit 之交互作用,同款修正會使單次行為改變,後於同日另以「代號加待套用值遮蔽」處理(9.1 末列、R-LW-PENDING、9.4)。

### 9.1 站點全集與盤點指令

判準(站點之定義):**async 之切換或狀態函式,於 await、計時器或 Promise 回呼之後寫入「決定終態之欄位」,且可被較晚之呼叫重入**。各站點各自在元件內實作(無共用輔助函數:欄位名、await 位置與放棄後之處置各異),寫法一致:

- 函式開頭、第一個 await 之前:`let tagXxx = genID()`(`wsemi/src/genID.mjs`),`vo.___tagXxxNow___ = tagXxx`。欄位**不宣告於 `data`**(非響應式,與 `WDrawer` 之 `___afloatFromAuto___` 同款),與元件既有之判定欄位分離。
- 每個 await 之後、寫入決定性狀態之前:`if (vo.___tagXxxNow___ !== tagXxx) { return }`。被取代之呼叫**不設任何旗標、不清計時器、不改任何狀態**,由較晚之呼叫負責到底。

| 站點 | 代號欄位 | 放棄比對之位置 | 測試檔(案數) |
|---|---|---|---|
| `src/components/WDrawer.vue` `toggleValue` | `___tagToggleNow___` | `waitFun($el)` 之後 | `e2e-drawerOverlap`(8) |
| `src/components/WListExpandItem.vue` `updateHeightContent` | `___tagHeightNow___` | `waitFun($el)` 之後(寫入 `heightContent` 前) | `e2e-expandItemOverlap`(4) |
| `src/components/WListVertical.vue` `updateUseItems` | `___tagUseItemsNow___` | `funFilter` 回 Promise 並 `await` 之後 | `e2e-listVerticalOverlap`(5) |
| `src/components/WTree.vue` `setData` | `___tagSetDataNow___` | `getRowsFromData`、`waitFun(wdl)`、`wdl.setRows` 各之後 | `e2e-treeDataOverlap`(WTree 7) |
| `src/components/WJsonView.vue` `setData` | `___tagSetDataNow___` | `parseData`、`waitFun(wt)`、`wt.setData` 各之後;`finally` 只讓最後一次解鎖 `lockFromSetData` | `e2e-treeDataOverlap`(WJsonView 8) |
| `src/components/WPanelScrollyCore.vue` `updateScrollTop` | `___tagScrollTopNow___`(另持待套用值 `___scrollTopWait___`,見 R-LW-PENDING) | `waitFun(divShell、divBar)` 之後(寫入 `scrollTop` 前);放棄者不改待套用值 | `e2e-scrollyCoreOverlap`(24) |

盤點指令(新增 async 狀態寫入站點或改動上列函式前先跑,逐筆判是否同類):

- 代號站點全集:`git grep -nE "___tag\w+Now___" -- src`(須與上表逐列相符)。
- await 站點:`git grep -nE "\bawait\b" -- src/components src/js`(2026-12-14 計 13 檔、48 行)。
- 計時器與 Promise 回呼站點:`git grep -nE "setTimeout\(|\.then\(" -- src/components src/js`(2026-12-14 計 12 檔含 `setTimeout`、7 檔含 `.then(`)。
- 同類站點判定:該站點之決定性欄位是否「於 await 後以較早呼叫之輸入寫入」;若寫入值取自 await 後之即時狀態(`live` 讀取),或呼叫為各自須生效之命令(每次皆要做),或已有明確之最後一次為準機制,皆非同類。

### 9.2 規則

| 規則 | 內容 |
|---|---|
| **R-LW-TAG** | 同類站點(9.1 判準)須於第一個 await 之前取代號、記於非響應式實例欄位,每個 await 之後比對,被取代即放棄。 |
| **R-LW-QUIET** | 被取代之呼叫放棄時不設旗標、不清計時器、不改狀態(不得為「善後」而寫入欄位);代號欄位與既有判定欄位(如 `WDrawer` 之 `tagStateNow`,供 `settleState` 比對)分離,不共用。 |
| **R-LW-SINGLE** | 無重疊時行為不變:單次呼叫、順序正常之重疊(較晚者先完成者另計)結果與修前相同。 |
| **R-LW-UNLOCK** | 呼叫持有鎖(如 `WJsonView` 之 `lockFromSetData`)者,只由「最後一次」解鎖;被取代者不得提前解鎖。 |
| **R-LW-TEST** | 每個同類站點須有「較早者較晚完成」之重疊案(修前紅)、「較早者先完成(順序正常)」案與單次呼叫回歸案(修前亦綠);等待以事件或狀態同步,不以固定延時。 |
| **R-LW-PENDING** | 站點之決定性欄位同時由元件**自發**之回寫路徑(經 `.sync` 把目前值寫回父層)更動者,只加代號會使「只給一次初始值」之單次案轉紅(自發回寫之未套用值取代等待中之初始值):另持**待套用值**(非響應式實例欄位,僅最後一次之呼叫持有),自發回寫於「待套用值存在且與目前實際值不同」時不發出;待套用值於套用後清除、等待失敗時清除(僅最後一次之呼叫清除);被取代之呼叫不改待套用值。待套用值與目前相同(如預設 0)時照常發出,事件不變。**補發**:清除待套用值時,若期間有被遮蔽之發出、套用未改變實際捲動值(如內容不可捲動,夾限後與原值相同,不會有捲動事件)且目前值與給定值不同,補發一次目前值使父層與實際一致(修前由被遮蔽之自發發出達成);無被遮蔽之發出(非首次渲染之更新)不補發,事件與修前相同。 |

### 9.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-LW-TAG、R-LW-QUIET、R-LW-TEST(`WDrawer`) | `e2e-drawerOverlap`(8 案) | 重疊:掛載 `value=true`(浮動與非浮動)後於 `$nextTick` 改 `false`,終態 `hidden`、抽屜不在可視範圍、無浮動遮罩;依序改 `false` 再 `true` 以最後一次為準;反向(`false` → `true`)。單次:真按鈕開關、`autoSwitchToHide`、`autoSwitchToShow`、初始 `value=true`(掛載時待決之切換不被放棄)。以 `state` 屬性事件序列同步 |
| R-LW-TAG、R-LW-TEST(`WListExpandItem`) | `e2e-expandItemOverlap`(4 案) | 重疊:掛載 `active=true` 後 `$nextTick` 改 `false`,終態 `collapsed`、內容區高度 0(不得殘留展開高度);反向。單次:初始 `active=true`、點標題列展開再收合 |
| R-LW-TAG、R-LW-TEST(`WListVertical`) | `e2e-listVerticalOverlap`(5 案) | 以測試持有之 Promise 控制 `funFilter` 完成先後:`query` 由 `x` 改 `b`,較早者較晚完成,清單為 `b` 之結果且不再為 `x` 發出後續過濾呼叫;順序正常;單次非同步過濾與內建關鍵字過濾 |
| R-LW-TAG、R-LW-UNLOCK、R-LW-TEST(`WTree`、`WJsonView`) | `e2e-treeDataOverlap`(共 15 案:各元件 7 案加 `WJsonView` 上鎖 1 案) | 以 Worker 建立數、已回覆數與最後活動時間判靜止:大量資料(較慢)先設、單一節點(較快)後設,面板與內部 rows(`getRows`)皆為單一節點;反向(順序正常);單次小、單次大;大量資料靜止後再設單一節點。**逐道比對專屬案**(由 mutcheck 存活者補入):①較早者轉換完成後停在等待面板元件(以暫時拿掉 `$refs.wdl` 或 `$refs.wt` 使其輪詢),較晚者取代,放開後較早者不得寫入面板(包裝 `wdl.setRows`、`wt.setData` 計次與資料量);②較早者寫入面板之當下(包裝內同步改 data)被取代,較早者不得執行寫入後之後續處理(`defaultToggleItems`、`getLineNumberWidth` 只由較晚者執行一次);③`WJsonView`:較早者(已被取代)先完成時,較晚者寫入其內 WTree 之前須維持上鎖(逐畫面記錄 `lockFromSetData`) |
| R-LW-TAG、R-LW-QUIET、R-LW-PENDING、R-LW-SINGLE、R-LW-TEST(`WPanelScrollyCore`) | `e2e-scrollyCoreOverlap`(24 案) | 重疊:初始 `0` → `200`、`200` → `0`、`200` → `300`(掛載後 `$nextTick` 改值,終態為最後一值,遲到之舊值不得寫回、不發出);順序正常(連續兩 tick `300` 再 `50`)。單次回歸(修前亦綠):初始 `200` 不再改、靜止後各改一次且各發出恰 1 次、真滑鼠滾輪、父層不回寫(單向 prop)時使用者捲動後改變尺寸仍各發出目前捲動值(待套用值套用後即清除)、設定捲軸條、初始超過範圍(夾在最大值)、內容過短(初始值時父層同步為 `0`;非首次渲染之外部改值不補發)。首次渲染尺寸偵測:初始 `200`、`5000` 時父層不得收到尚未套用之 `0`;初始 `0` 時事件不變。**閘控案**(以替身 `waitFun`〔`test/tools/e2e-stub-waitFun.mjs`〕依呼叫序號等閘門放行或拒絕,事件同步):更新仍在等待時發生尺寸偵測不發出;待套用值等於目前時照發;較晚者先完成、較早者後到不寫回;較早者先返回或先失敗時較晚者之待套用值仍在;最後一次之等待失敗或內容不可捲動而套用未改變捲動值時,待套用值清除並恰補發 1 次目前值(以事件時序辨識補發與尺寸偵測之發出),其後尺寸偵測逐處理函數照常發出 |

- 重疊案之修前紅(2026-12-14 實測,修前複本):`WDrawer` 狀態序列 `hidden → hiding → opening → opened` 且抽屜在可視範圍、遮罩在;`WListExpandItem` 內容區高度 120 且 inline `height: 120px`;`WListVertical` 清單 `apple, banana`(應為 `banana`);`WTree`、`WJsonView` 面板顯示遲到之大量資料。順序正常與單次案修前亦綠(證明只有重疊之行為改變)。
- 代號比對之逐項變異(`--custom` 手寫,各站點刪除與反轉比對)見 `sgud/state/state.md` 最近一次驗證。

### 9.4 已知限制(文件化,待裁示者另列)

- **`WPanelScrollyCore.updateScrollTop` 已套用(2026-12-14;2.5.105 起),行為差異限首次渲染**:成因分兩層,只修第一層會使「初始 `scrollTop=200` 且不再改」由綠轉紅(終態 0)。①`waitFun(divShell、divBar)` 之後以閉包內之舊 `scrollTop` 寫入,較早呼叫後到覆寫較晚者(代號,R-LW-TAG);②首次渲染時 `divShell` 尚未存在,初始值須等待(輪詢週期 20 ms)才套用,其間尺寸偵測(`resizePanel`、`resizeShell`)以未套用之 `divShell.scrollTop`(0)發出 `update:scrollTop`,`.sync` 回寫使父層之 `scrollTop` 變 0、立即以 0 重新呼叫 `updateScrollTop`,於最後一次為準之下取代等待中之 200。修前靠遲到之舊 200 寫回才使初始值生效。修法為代號加待套用值(R-LW-PENDING):待套用值存在且與目前 `divShell.scrollTop` 不同時,兩處尺寸偵測不發出。
  - **事件差異**(唯一之對外行為變更,視為缺陷之修正):初始 `scrollTop` 非 0 時,首次渲染不再發出尚未套用之 `update:scrollTop(0)`(初始 200 → 修前 `[0, 0, 0, 200]`,修後 `[200, 200]`;初始 5000 超過範圍 → 修前 `[0, 0, 600, 600]`,修後 `[600, 600]`;內容過短不可捲動 → 修前 `[0, 0, 0]`,修後套用時補發 1 次 `0`,其後隨尺寸偵測之時序可再有 `0`);終態與修前相同,重疊案之終態由錯誤之舊值改為最後一值。初始為 0(預設)時待套用值等於目前,事件不變;靜止後之單次更新、真滑鼠滾輪、捲軸條、外部改值之事件與修前逐項相同(`e2e-scrollyCoreOverlap` 單次回歸案修前亦綠)。
  - **遮蔽僅發生於首次渲染**:非首次之更新,`divShell` 已存在,`waitFun` 於首次檢查即成立,待套用期間只有一個微任務,其間不會發生尺寸偵測。待套用值之清除覆蓋全部路徑(套用後、`divShell` 已不存在、等待失敗〔僅最後一次之呼叫清除〕),閘控案逐路徑釘住;未清除將使尺寸偵測永久不發出。
  - 替代方案(未採):只加代號(單次案轉紅,已驗證);等待後改讀即時 `prop`(重疊案仍紅:父層已被自發之 0 改寫);不論是否相同一律遮蔽(預設 0 時事件改變,為較大之行為變更);移除尺寸偵測之 emit(對外事件變更較大,須裁示)。探針序列與紅燈證據於本輪另存,不入庫。
- **`WDrawer` 之 `settleState` 與雙呼叫路徑**:`autoSwitchToHide`、`autoSwitchToShow`、`ckToggle` 先呼叫 `toggleValue` 再發 `input`,父層回寫 `value` 後 `changeValue` 又呼叫一次(同值);兩次重疊時較早者被放棄、較晚者到底,終態與修前相同,僅少一次重複之階段計時。`settleState` 與 `tagStateNow` 之判定未動(狀態缺口 5 仍在)。
- `WTree.setData`、`WJsonView.setData`:資料非陣列或物件時,該次呼叫仍於進入時取代前一次之代號(較早者放棄、本次回錯誤訊息);要改為不取代,須先判型別再取代號,未做。
- `WDrawer` 之 computed `changeValue` 內含副作用(呼叫 `toggleValue`、寫 `valueTrans`),本輪不重構,僅提案。
- 非同類站點(2026-12-14 逐筆判讀,理由):`WDynamicList` `setRows`(已有鎖加 `rowsTemp` 之最後一次為準)、`processItems`(`fun` 同步改共用 items,以呼叫序為準)、`refreshCore`(等延遲先進先出,await 後讀即時狀態);`WTree` `filterItems`(`filterRunning` 加 `filterPending` 重跑最新狀態,已為最後一次為準)、`toggleItemByFun`、`operateItem`(各次呼叫皆為須生效之命令);`WExplorer` 之 `cb` 回 Promise 後觸發點擊(命令);`WColorPickHue.plotBackground`(await 後讀即時 props 重繪,可重入且冪等);`WImageLazy`(讀即時 `url` 並 `clearTimeout`);`WTextSuggestCore.triggerAll`、`WDialog` 振動與 `buildPopper` 之裝飾性計時、`WExplorer` 之延遲 emit(計時固定、先進先出,不決定終態);`createTransitionState`(自帶代號)。
- 疑似同類但未重現(只列出,未動):`WTree` `updateSelections` 與 `checkItems` 於 `await wdl.processItems` 之後寫 `selectionsTrans`(快照於 `fun` 內依呼叫序建立;`processItems` 內 `refreshCore` 之等延遲為先進先出,實務上較早者先完成,未造出較早者後到之探針);`WColorSelect.openEyeDropper` 於 Promise 回呼寫 `valueNew`(取色視窗為瀏覽器所有,未驗證能否同時開兩個,無法於測試環境造出重疊)。日後要補探針,先以 9.1 之盤點指令確認站點仍在。

## 十、表格類共用函數:`cvCellText`、`pickRowsByKeys`、`autoComparator`、`filterRowsByAll` 為公開之深層模組(單一擁有者)

> 狀態:**生效**(2026-12-17;未發布)。來源:排程第 1279 項(使用者 2026-12-16 裁示:下游兩個表格類自有套件各有重複之 4 個函數,統一由本套件提供)。本階段只新增模組與測試,**無任何元件呼叫它們**;下游複本之改接與刪除另案。相依:`wsemi`(`isnull`、`isundefined`、`isstr`、`isnum`、`cstr`、`isarr`、`iser`、`isestr`、`cdbl`、`binstr`)與 `lodash-es`(`get`、`size`、`join`、`values`;由 wsemi 帶入而免宣告,與 `WTree.vue`、`isPropUnchanged.mjs` 同以 `lodash-es/<函數>.js` 匯入)。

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
| **R-TF-CELLTEXT** | `cvCellText(v)` 恆回字串、不拋錯、不改輸入。依序:①`null`、`undefined` → `''`;②字串或數字(wsemi `isstr`、`isnum`;數字含 `Infinity`、`-Infinity`,不含 `NaN` 與 BigInt)→ `cstr(v)`(`-0` 得 `'0'`);③其餘(物件、陣列、布林、`Date`、`NaN` 等)→ `JSON.stringify(v)`;結果非字串(函數、`Symbol` 得 `undefined`、`toJSON` 回 `undefined`)或拋錯(循環參照、BigInt、`toJSON` 或 getter 拋錯、已撤銷之 Proxy)→ `''`。 |
| **R-TF-PICK** | `pickRowsByKeys(rows, keys)`:`rows` 或 `keys` 非陣列,或 `keys` 為空陣列 → `[]`;否則回新陣列,長度與列序同 `rows`,各列為新物件,鍵序同 `keys`(重複之 key 只留一個),值為 lodash `get(row, key, '')`:`key` 可為路徑(如 `'a.b'`),結果之鍵名為 key 字串本身;預設值只代 `undefined`(`null`、`0`、`false`、`NaN` 維持原值);列為 `null`、`undefined` 或原始值時各鍵為 `''`;列內字面含點之自有鍵優先於巢狀路徑;值為物件或陣列者以同一參照傳出;不改輸入。 |
| **R-TF-PROTO** | `pickRowsByKeys` 之值一律以**自有鍵**寫入,含鍵名 `'__proto__'`(以賦值寫入會改設原型而非建立自有鍵,值被忽略或改變原型);結果物件之原型恆為 `Object.prototype`;自有 `'__proto__'` 鍵可列舉、可寫入、可設定,經 `JSON.stringify` 保留。僅鍵名為 `'__proto__'` 者以 `Object.defineProperty` 寫入,其餘仍賦值(200 萬次儲存格寫入實測:全用 `defineProperty` 1045 ms、賦值 258 ms、賦值加 `'__proto__'` 守門 172 ms)。 |
| **R-TF-CMP** | `autoComparator(a, b)` 恆回數字、不拋錯、不改輸入,可直接作 `Array.prototype.sort` 之比較函數。依序:①以 wsemi `iser` 判無效(`null`、`undefined`、`''`、`NaN`、空物件、空陣列;`0`、`false`、`' '`、非空物件與陣列、函數、`Symbol`、BigInt、`Date` 皆非無效):兩者皆無效 `0`,僅 a 無效 `-1`,僅 b 無效 `1`;②兩者皆 `isnum`(數字或數字字串,含前後空白者與 `Infinity`):`cdbl(a) - cdbl(b)`(`Infinity` 經 `cdbl` 取 `Number.MAX_VALUE`,同號相減為 `0` 而非 `NaN`;結果可為 `-0`,如 `(-0, 0)`,數值等於 `0`);③兩者皆非空字串:長度(lodash `size`)不同回長度差(短者在前),相同回 `a.localeCompare(b)`;④其餘(數字對非數字字串、布林、函數、BigInt、`Date`、非空物件等)回 `0`,不轉型比較。 |
| **R-TF-FILTER** | `filterRowsByAll(rows, filterall)`:`rows` 非陣列 → `[]`;`filterall === ''` → 回輸入之同一陣列(同一參照,不逐列判斷);否則各列以 `join(values(row), '')`(依鍵序、無分隔字元、`null` 與 `undefined` 視為空)串接,經 wsemi `binstr`(字面、區分大小寫之包含判定)保留符合者,回新陣列(列為同一參照、序同輸入);只有 `''` 不過濾,`' '` 仍過濾;稀疏陣列之空洞不保留;不改輸入。 |

### 10.3 規則 → 測試

四檔皆在檔頭寫明行為表,每案以 `//格:` 註明對應之格;輸入皆為真實型別(真正之 `null`、函數、`Symbol`、循環參照物件,自有 `'__proto__'` 鍵以 `JSON.parse` 建立)。

| 規則 | 測試(案數) | 內容 |
|---|---|---|
| R-TF-CELLTEXT | `unit-cvCellText`(24 案) | T1 `null`、`undefined`(含不給引數);T2 字串原樣(中文、空字串、空白、換行、數字字串,不加引號、不 `trim`);T3 數字(含 `-0`、`Infinity`、`-Infinity`,不是 JSON 之 `'null'`);T4 物件、陣列、布林、`NaN`(得 `'null'`)、`Date`、`Map`、`Set`、類別實例、成員為 `undefined` 或函數、`toJSON` 回字串、包裝物件;T5 函數、箭頭函數、類別、`async` 函數、`Symbol`、`toJSON` 回 `undefined` 或函數;T6 循環參照(物件與陣列)、BigInt、`toJSON` 與 getter 拋錯、已撤銷之 Proxy;T7 約 38 種輸入逐一恆回字串且不拋錯、不改動輸入 |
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
- `cvCellText`:`NaN` 非 `isnum`,依 JSON 規則得 `'null'`;BigInt 非 `isnum` 且使 `JSON.stringify` 拋錯,得 `''`;`Date` 得帶引號之 ISO 字串(如 `'"1970-01-01T00:00:00.000Z"'`)而非 `toString`。
- `autoComparator`:①長度用 lodash `size`(代理對字元算 1 個,如 `'😀'` 為 1,`.length` 為 2),與兩份舊複本相同,行為表未釘此點;②`localeCompare` 之次序依執行環境之 ICU,測試只斷言正負號;③**數字字串與非數字字串混排時不滿足遞移性**(行為表③④所致,兩份舊複本相同):`'0.0001'` 與 `'1'` 皆為數字字串,依數值 `'0.0001' < '1'`;`'0.0001'` 與 `'abc'` 走長度路徑得 `'0.0001' > 'abc'`,`'abc'` 與 `'1'` 得 `'abc' > '1'`,成環;`Array.sort` 之結果隨輸入次序而異(2026-12-17 實測:`['0.0001','1','abc']` 與 `['abc','1','0.0001']` 排為 `['0.0001','1','abc']`,`['1','abc','0.0001']` 排為 `['1','abc','0.0001']`)。同欄資料型別一致(全為數字或全為非數字字串)時不發生;欄位混有兩類字串時,使用端須自行處理或另案修訂行為表。④結果可為 `-0`(如 `(-0, 0)`)。
- `filterRowsByAll`:各列以全部欄位值串接後比對,無分隔字元,故 `filterall` 可跨欄位誤中(如 `{ a: 'x', b: 'y' }` 被 `'xy'` 命中),此為行為表所定。極大之 `rows` 每次過濾皆重新串接各列,成本隨資料量線性增加,使用端須自行評估是否防抖。

## 十一、WTooltip／WPopup 觸發層:tabindex 選項、鍵盤操作、Esc、觸控處理

> 狀態:**生效**(2026-12-17 cv347;2026-12-18 第 2 輪 cv347b 補 `editable` 為 false 之處理,見 R-TRG-EDITABLE;未發布)。來源:Gitea #347(使用端提出;使用者 2026-12-17 裁示擴大範圍,除 tabindex 選項外補齊鍵盤與觸控)。要求:未給新選項者,除下列明定之改變(觸控點選不顯示提示窗、觸控捲動不重判、鍵盤操作、鍵盤焦點外框、`triggerTabindex` 之內部元件傳入)外不變:滑鼠懸停顯示、移出隱藏、滾輪捲動依游標所在處顯示,彈窗以 click 開啟、點外面關閉(滑鼠與觸控)。依據:WAI-ARIA APG tooltip 範式(聚焦顯示、失焦隱藏、Esc 關閉)、WCAG 2.2 SC 1.4.13(可關閉)、MUI Tooltip 之觸控長按(`enterTouchDelay` 700 ms、`leaveTouchDelay` 1500 ms)、`PointerEvent.pointerType`。

### 11.1 單一擁有者與站點全集

- 單一擁有者:觸發層之模板、選項與外框 CSS 在 `src/components/WTooltip.vue`(根下之 `div.WTooltipTrigger`);行為核心(指標類型追蹤、Esc 註冊表、顯示與隱藏之判定、觸控長按)在 `src/js/buildPopper.mjs`;`WPopup.vue` 為薄包裝(`<WTooltip v-bind="{...$props, mode:'popup'}">`),僅宣告並轉傳 `triggerTabindex`。`buildPopper` 於本套件只被 `WTooltip` 呼叫;下游 w-vditor-vue 以自有之 `vo` 呼叫(見 R-TRG-COMPAT)。
- 站點與盤點指令(2026-12-17 實跑;新增站點或改動前先跑,命中 0 或遠多於所列者,是指令寫錯):

| 範圍 | 指令 | 命中 |
|---|---|---|
| 以 WTooltip、WPopup 為底之元件 | `git grep -nE "<(WTooltip\|WPopup)\b" -- "src/components/W*.vue"` | 13 筆、11 檔(WButtonChip 1、WButtonCircle 1、WColorSelect 1、WPopup 1〔包 WTooltip〕、WPopupEditText 1、WProgressCircle 1、WSegmentsVertical 2、WShellEllipse 2、WTextSuggestCore 1、WTimedayCore 1、WTree 1) |
| 傳入 `triggerTabindex` 者 | `git grep -nE ":triggerTabindex=" -- "src/components/W*.vue"` | 3 筆(WButtonCircle、WButtonChip 傳 `null`;WTextSuggestCore 於 select 模式傳 `0`、suggest 模式傳 `null`) |
| 元件內之 Esc 處理(判斷有無衝突) | `git grep -nE "Escape\|keyCode\|\.esc\b\|'Esc'\|\"Esc\"" -- "src/components/W*.vue" "src/js"` | 1 筆(`buildPopper.mjs` 之 Esc 註冊表);其他元件無 Esc 處理,故無衝突 |
| 觸發層之事件綁定(`WTooltip.vue`) | `git grep -nE "@(pointer\|mouse\|focus\|key\|click)\w*=" -- src/components/WTooltip.vue` | 11 筆(`click`、`pointerenter`、`pointerleave`、`mouseenter`、`mouseleave`、`pointerdown`、`pointerup`、`pointercancel`、`focusin`、`focusout`、`keydown`) |
| `buildPopper` 對外新增之觸發層方法 | `git grep -nE "^    ev\.ev\w+ =" -- src/js/buildPopper.mjs` | 10 筆(`evShow`、`evHide` 為既有,新增 `evEnter`、`evLeave`、`evPointerdown`、`evPointerup`、`evFocusin`、`evFocusout`、`evKeydown`;第 2 輪再加 `evEditableOff`) |
| `editable` 轉 false 之收回(R-TRG-EDITABLE) | `git grep -nE "evEditableOff" -- src` | 4 筆(`buildPopper.mjs` 3:說明註解、定義、匯出各 1;`WTooltip.vue` 1:watch `editable` 之呼叫) |
| WShellEllipse 圖示容器之 `tabindex`(無提示文字者之停點) | `git grep -nE ":tabindex=" -- src/components/WShellEllipse.vue` | 2 筆(左、右圖示各 1;有提示文字者不帶,無者為 `0`) |
| window 層字面註冊之監聽 | `git grep -nE "addEventListener\('" -- src/js/buildPopper.mjs` | 6 筆(`keydown` 之 Esc 1;捕獲階段 `pointerdown` 1;既有 `mousemove`、`mousedown`、`mouseup`、`scroll` 各 1);指標類型追蹤以變數 `type` 註冊 `pointerdown`、`pointermove`、`pointerover`、`wheel`(捕獲、passive),不在此指令內,以 `git grep -nE "pointerTrackerTypes\|acquirePointerTracker\|releasePointerTracker\|acquireEsc\|releaseEsc" -- src/js/buildPopper.mjs` 盤(11 筆) |

- 內部元件逐一判定(`triggerTabindex` 傳入與停駐點;停駐點數以 `e2e-tooltipKeyboard` 實量,改前 → 改後):

| 元件 | 觸發內容本身可聚焦? | 傳入 | 理由 | 停駐點(改前 → 改後) |
|---|---|---|---|---|
| WButtonCircle | 是(內層 `div[tabindex=0]`,`keyup.enter`) | `null` | 內層已是停點,觸發層再佔一個即雙停點 | 2 → 1 |
| WButtonChip | 是(內層可點層 `tabindex=0`,關閉鈕同) | `null` | 同上;框層原有之 `tabindex=1` 已於第十二節移除 | 3 → 2(cv347);無關閉鈕者現為 1,有關閉鈕者 2(cv1353);`editable` 為 false 時可點層不佔停點(cv1361) |
| WShellEllipse | 否(兩個圖示) | 傳 `editable?0:null`(cv1361) | 有提示文字之圖示:觸發層為其單一停點,圖示外層 wrapper 不帶 `tabindex`(其 `keyup.enter`、`keydown` 仍留,事件自觸發層冒泡)。無提示文字之圖示:其提示窗 `editable` 為 false,依 R-TRG-EDITABLE 觸發層不佔停點,改由 wrapper 帶 `tabindex="0"` 為單一停點,否則可點之圖示將無法由鍵盤到達。`WShellEllipse` 之 `editable` 為 false 時兩種圖示皆不佔停點(wrapper `:tabindex="(hasXIconTooltop\|\|!editable)?null:0"`、觸發層 `triggerTabindex` 傳 `null`),提示文字仍可由滑鼠移入顯示 | 4 → 2(兩圖示各 1;有無提示文字皆各 1);`editable` 為 false 時 0 |
| WTextSuggestCore | select 模式否、suggest 模式是(輸入框) | select `0`、suggest `null` | select 模式觸發內容為唯讀顯示,需觸發層為停點;suggest 模式輸入框即停點 | WTextSelect 1 → 1;WTextSuggest 2 → 1 |
| WProgressCircle、WColorSelect、WPopupEditText、WTimedayCore、WSegmentsVertical | 否 | 預設 `0` | 觸發內容不可聚焦,觸發層為唯一停點,鍵盤使用者可開啟彈窗(WSegmentsVertical 鍵盤只開啟彈窗,不執行其內層之 `@click`,見 11.4);WProgressCircle 無提示文字時 `editable` 為 false,依 R-TRG-EDITABLE 不佔停點(其本身無可操作內容);WColorSelect 傳入之 `editable` 為 false 時同 | 不變 |
| WTree | 否 | 預設 `0` | 傳 `null` 只會移除鍵盤路徑;其內另有可聚焦元素為既有狀況,不在本輪範圍 | 不變 |

不傳長按(`touchLongPress`):內部元件一律不啟用,理由見 11.4。

### 11.2 規則

| 規則 | 內容 |
|---|---|
| **R-TRG-TABINDEX** | 觸發層 `tabindex` 由 `triggerTabindex`(Number)決定:預設 `0`(與改前相同);`null` 不輸出該屬性;整數照用(含 `-1`、正整數);其餘(非整數、`NaN`、字串、`undefined`)視為 `0`。`WPopup` 同名宣告並以 `$props` 轉傳。不得移除預設 `0`(使用者已裁示保留)。內部元件之傳入以 11.1 表為準,新增元件或改動元件時逐一判定。`editable` 為 false 時一律不輸出該屬性(優先於 `triggerTabindex`,見 R-TRG-EDITABLE)。 |
| **R-TRG-EDITABLE** | `editable` 為 false 時觸發層不佔 Tab 停點、不留顯示(第 2 輪,2026-12-18;`WPopup` 轉傳 `editable`,同):①`WTooltip.vue` 之 `useTriggerTabindex` 於 `!vo.editable` 時回 `null`(不輸出 `tabindex`),優先於 `triggerTabindex`(含 `-1` 與正整數);轉 true 時依 R-TRG-TABINDEX 恢復,**不自動顯示**。②`WTooltip.vue` 之 watch `editable` 於轉 false 時呼叫 `ev.evEditableOff('editable')`:`updateValue`、`triggerEvent`、`evHide` 於不可編輯時皆直接跳出,顯示中者不會自行收回,故由 `evEditableOff` 直接把顯示狀態改回 false、經 `displayPopper` 隱藏(發出 `hide`),並於 `$nextTick` 發出 `input(false)`(`vo.$emit` 與 `ev.emit` 雙發;非 isolated 之外部值才能同步,否則外部值停在 true、日後不變而無法再顯示);同時清除觸控長按之計時與文字選取暫停、鍵盤焦點狀態(`focusVisible`;`escDismissed` 於游標不在觸發層時一併清除,游標仍在則保留,同 `focusout` 之收尾)——焦點留在已被移除 `tabindex` 之觸發層時,`focusout` 於其後一幀才送出(Chromium headless shell 以探針實測:`blur`、`focusout` 於移除後下一幀各送一次;他引擎未驗),不依賴它:送出前(或不送出之引擎)殘留之 `focusVisible` 會使游標離開不隱藏,殘留之 `escDismissed` 使其後聚焦不顯示。③焦點之去向由瀏覽器決定,不移動焦點。④`ev.evEditableOff` 為追加之方法,下游以自有 `vo` 呼叫者不受影響(R-TRG-COMPAT)。內部元件以 `:editable="hasTooltop"` 控制提示文字有無者(WButtonCircle、WButtonChip、WShellEllipse、WProgressCircle),無提示文字即不佔停點;WShellEllipse 之圖示可點,故無提示文字之圖示改由其 wrapper 帶 `tabindex="0"`(見 11.1 表)。 |
| **R-TRG-KEY** | 彈窗模式:觸發層 `keydown` 之 `Enter`、空白鍵(`' '`、`'Spacebar'`)僅在 `event.target` 為觸發層本身(`funGetDivTrigger()`)時 `evShow('popup','keydown')` 開啟;空白鍵 `preventDefault`(避免捲動頁面),`Enter` 不 `preventDefault`;帶 `alt`、`ctrl`、`meta` 修飾鍵或輸入法組字中(`isComposing`)不處理;按住之重複事件(`repeat`)仍 `preventDefault` 但不再開啟(cv1361:清單項目按住選取後焦點交回觸發層,重複事件會再次開啟)。觸發層內之按鈕等照舊由其 `click` 冒泡開啟,不得重複開啟(`target` 非觸發層即不處理)。提示窗模式不處理 `keydown`。 |
| **R-TRG-FOCUS** | 提示窗模式:`focusin` 時僅在 `e.target.matches(':focus-visible')`(鍵盤操作;不支援之瀏覽器視為否)為真才顯示(記 `focusVisible`);滑鼠點擊取得焦點不顯示。`focusout` 時 `relatedTarget` 在觸發層內(焦點於觸發層內移動)不處理;否則清 `focusVisible`,游標仍在觸發層(`hover`)時維持顯示,否則隱藏。鍵盤焦點所致之顯示,不因捲動(`windowScroll`)或指標離開而隱藏。 |
| **R-TRG-ESC** | `Esc` 由 `buildPopper` 之模組層單一 `window` `keydown`(冒泡階段)監聽處理,實例以引用計數登錄(首個實例掛上、最後一個銷毀時移除):①`key` 非 `'Escape'`、`'Esc'`,或 `defaultPrevented`,或 `isComposing` 即不處理;②有已顯示之提示窗者,**只關閉全部已顯示之提示窗**後返回;③否則只關閉「最上層」之彈窗(`checkTriggerEff()`,即遞層取消機制判定之最上層);焦點位於該彈窗內容區內時,**先把焦點交回觸發層**(觸發層本身不可聚焦者交給其內第一個可聚焦元素)再關閉。有顯示中之 WDialog 時,②之後改為彈窗與 WDialog 依 z-index 只處理最上層一個(R-KB-DIALOG-ESC)。不 `preventDefault`、不 `stopPropagation`。Esc 關閉提示窗後,游標或焦點仍在觸發層上時不再自動重新顯示(`escDismissed`),游標與焦點皆離開後解除。 |
| **R-TRG-OUTLINE** | 觸發層 `class="WTooltipTrigger"` 之 scoped CSS:`outline: none`;`:focus-visible` 時 `outline: 2px solid #1e88e5; outline-offset: 1px`(本套件焦點色,實量 `rgb(30, 136, 229)`)。滑鼠點擊取得焦點不出現外框,鍵盤聚焦出現。不再以內聯樣式設 `outline`(內聯會壓過 `:focus-visible`)。`outline: none` 於 Chromium 下不可觀察(其使用者代理樣式只對 `:focus-visible` 畫環),保留為不支援 `:focus-visible` 之舊瀏覽器(其使用者代理樣式對 `:focus` 畫環)之後備。 |
| **R-TRG-TOUCH** | 觸控以**逐次指標事件之 `pointerType`** 判斷,不以 `matchMedia`:模組層以引用計數於 `window` 捕獲階段(passive)監聽 `pointerdown`、`pointermove`、`pointerover`、`wheel` 記「最後一次指標類型」(`mouse`、`pen`、`touch`;`wheel` 無 `pointerType`,僅由滾輪或觸控板產生〔觸控螢幕之捲動不產生〕,一律記為 `mouse`,供混合裝置於觸控後改用滾輪捲動時回復滑鼠判斷;最後一個實例銷毀時回 `mouse`)。觸發層 `pointerenter`/`pointerleave` 與 `mouseenter`/`mouseleave` 皆綁 `evEnter`/`evLeave`:有 `pointerType` 者以之為準(`pen` 視同 `mouse`),無者(觸控後瀏覽器補發之滑鼠相容事件)以最後一次指標類型為準;類型為 `touch` 時**不顯示也不隱藏**。`windowScroll` 於最後一次指標為 `touch` 時不依游標座標重判(座標為點擊當下之補發座標),僅隱藏已顯示之提示窗(`focusVisible` 者除外)後返回;為 `mouse`、`pen` 時維持原重判。彈窗之 click 開啟與點外面關閉不變。 |
| **R-TRG-DEDUP** | 真滑鼠進入觸發層時,瀏覽器先送 `pointerenter` 再補送無 `pointerType` 之 `mouseenter`(離開同理),樣板兩者皆綁,故 `evEnter`/`evLeave` 須只處理一次:`_vo.hoverByPointer` 記 `hover` 最近一次是否由帶 `pointerType` 之事件設定;無 `pointerType` 之事件在「`hover` 已為目標值且由指標事件所設」時略過(`evEnter`:`hover` 為真時;`evLeave`:`hover` 為假時)。僅有相容事件者(無前導指標事件之合成滑鼠事件)與指標事件離開後單獨之相容事件照常處理。理由:非 isolated 組件之顯示狀態只在 `$nextTick` 發出 `input` 後由父層寫回,同一工作內 `vo[keyShow]` 未更新,`evShow`/`evHide` 之「已顯示不再顯示」守衛擋不住,同一次進入會發出兩次 `input(true)`。 |
| **R-TRG-LONGPRESS** | 觸控長按為**選用**(`touchLongPress`,Boolean,預設 `false`;`touchLongPressTime` 預設 `700`、`touchHideTime` 預設 `1500`,毫秒,非負有限數字,否則採預設):僅提示窗模式、`editable`、觸控 `pointerdown` 時啟動計時,逾 `touchLongPressTime` 顯示(`evShow('tooltip','longpress')`);放開(`pointerup`、`pointercancel`)時未達即取消,已顯示者於 `touchHideTime` 後隱藏;按下他處(`window` 捕獲 `pointerdown`,目標不在彈出層內)、再次按下、捲動即立刻隱藏。按壓期間以內聯樣式設觸發層 `user-select`、`-webkit-user-select`、`-webkit-touch-callout` 為 `none` 抑制文字選取,結束還原原值(Chromium 中前二者互為別名,須**先全數記錄原值再設值**)。長按連結(`<a href>`)時瀏覽器之連結選單不處理(見 11.4)。 |
| **R-TRG-COMPAT** | 下游以自有 `vo` 呼叫 `buildPopper` 者:新增之 `vo` 鍵(`touchLongPress`、`touchLongPressTime`、`touchHideTime`)一律以 `get` 取、可缺省;`ev` 之新方法為追加。Esc 註冊表與指標類型追蹤對所有呼叫 `buildPopper` 者生效(含下游),其行為依 R-TRG-ESC(不 `preventDefault`、略過 `defaultPrevented`)。 |

### 11.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-TRG-TABINDEX | `e2e-tooltipKeyboard`(`tabindex選項`) | 提示窗與彈窗(WPopup 轉傳)之預設 `0`、`null` 不帶屬性、整數照用、非整數退回 `0`;Tab 可達性(`0`、正整數可達,`-1` 僅程式聚焦,`null` 不可聚焦) |
| R-TRG-TABINDEX(內部元件) | `e2e-tooltipKeyboard`(`內部組件之Tab停駐點`) | 各組件可由 Tab 到達之元素表(WButtonCircle 1、WButtonChip 1〔無關閉鈕〕、WShellEllipse 2、WTextSelect 1、WTextSuggest 1、WPopupEditText 1、WColorSelect 1、WProgressCircle 1)與真鍵盤 Tab 序 |
| R-TRG-EDITABLE | `e2e-tooltipKeyboard`(`editable為false時觸發層不佔Tab停駐點…`、`內部組件於無提示文字或不可編輯時之Tab停駐點`,13 案)、`unit-buildPopperTrigger`(`evEditableOff…`,12 案)、`unit-buildPopper`(`ev` 方法清單含 `evEditableOff`) | e2e:`editable` 為 false 時各變體(提示窗與彈窗之預設、整數、`-1`、`null`)皆無 `tabindex` 屬性、真 Tab 略過;轉回 true 恢復且不自動顯示;焦點在觸發層時轉 false 不留顯示中之提示窗(含游標懸停所致、鍵盤所致、Esc 抑制不外洩);彈窗(鍵盤開啟、滑鼠開啟)轉 false 即收回;非 isolated(`v-model`)之外部值隨之回 false 且可再顯示;`editable` 恆為 true 時各只發出一次 `show`、`hide`;內部元件之停駐點表(無提示文字之 WButtonCircle、WProgressCircle、WShellEllipse 圖示,與 `editable` 為 false 之 WTextSelect、WColorSelect)與 WShellEllipse 無提示文字圖示之 Tab 加 `Enter` 觸發 `click-left`、`click-right`;單元:顯示中收回(提示窗、彈窗各 isolated 與否,發出 `hide` 與一次 `input(false)`)、未顯示或 `editable` 仍為 true 時不處理、重複呼叫只一次、`ev.on('input')` 亦收到一次 `false`、鍵盤焦點狀態(`focusVisible`)與 Esc 抑制(`escDismissed`,游標仍在觸發層時保留)之清除、觸控長按計時與 `user-select` 之還原 |
| R-TRG-KEY | `e2e-tooltipKeyboard`(`鍵盤開啟彈窗`、`內部組件以鍵盤操作`)、`unit-buildPopperTrigger`(鍵盤開啟) | Tab 聚焦後 `Enter` 開啟一次、空白鍵開啟且不捲動、觸發層內按鈕上之 `Enter`/空白鍵僅開啟一次、滑鼠 click 開啟不變;WTextSelect、WPopupEditText 鍵盤開啟與 Esc 關閉;單元層:非觸發層本身之 `target`、修飾鍵、`isComposing`、`Spacebar`、提示窗模式不處理 |
| R-TRG-FOCUS、R-TRG-OUTLINE | `e2e-tooltipKeyboard`(`鍵盤焦點顯示提示窗與焦點輪廓`)、`unit-buildPopperTrigger`(focus-visible) | Tab 聚焦顯示提示窗與外框(`rgb(30, 136, 229)`、`2px solid`)、Tab 離開隱藏;滑鼠點擊取得焦點無外框且游標移出後隱藏;`triggerTabindex=null` 不可聚焦、不顯示外框;彈窗觸發層鍵盤聚焦有外框、滑鼠點擊開啟無外框;單元層:`focusVisible`、`hover`、`escDismissed` 組合 |
| R-TRG-ESC | `e2e-tooltipKeyboard`、`unit-buildPopperTrigger`(Esc) | 彈窗焦點交回觸發層、提示窗 Esc 關閉且焦點與外框仍在;單元層:多彈窗只關最上層、提示窗優先、`defaultPrevented`、`isComposing`、非 Esc 鍵、`destroy` 後不處理 |
| R-TRG-TOUCH | `e2e-tooltipTouch`(`觸控點擊與捲動`、`滑鼠照舊`、`彈窗仍以觸控…`)、`unit-buildPopperTrigger`(指標類型、捲動) | 觸控點擊文字、連結(導覽一次、無殘留提示窗)、WButtonCircle 不顯示提示窗;點擊後觸控捲動不顯示捲動後游標處之列;觸控後改用滑鼠恢復;同一觸控裝置上滑鼠移入移出與滾輪捲動照舊;彈窗觸控開啟與點外面關閉;滑鼠移入某列顯示後改以觸控捲動(`windowScroll` 之觸控分支:隱藏且不依游標座標改顯示他列;滑鼠以合成事件送出,理由見 11.4 末項);合成事件逐一釘住觸發層各個綁定(`pointerenter`/`pointerleave`、`mouseenter`/`mouseleave`、觸控類型之進出不顯示不隱藏);單元層:`pointerType` 三類與無 `pointerType` 之相容事件、`pen` 視同滑鼠、追蹤器引用計數與重設、`wheel` 使混合裝置回復滑鼠判斷(`wheel` 監聽依引用計數掛載與移除) |
| R-TRG-DEDUP | `unit-buildPopperTrigger`(滑鼠進出去重) | 非 isolated 組件:`pointerenter` 後補發之 `mouseenter` 只發一次 `input(true)`、`pointerleave` 後補發之 `mouseleave` 只發一次 `input(false)`;`pen` 同;連續兩輪進出各發一次(去重不殘留);僅有相容事件、指標事件離開後單獨之 `mouseenter`、進入後單獨之 `mouseleave` 照常處理;isolated 組件同樣只處理一次 |
| R-TRG-LONGPRESS | `e2e-tooltipTouch`(`觸控長按`)、`unit-buildPopperTrigger`(長按,假時鐘) | 預設關閉不顯示且不暫停選取;啟用後約 700 ms 顯示、按壓期間 `user-select` 為 `none`、放開後再隱藏;未達 700 ms 不顯示;兩個時間可調;顯示後點他處、捲動立即隱藏;列清單長按只顯示該列;單元層:各計時邊界、再次按下、`pointercancel`、`destroy` 清除、`user-select` 原值還原 |

- 修前紅(2026-12-18 於最終測試檔實測,修前 = HEAD 之 `src`,以 `W_SRC_DIR` 指向其副本;`unit-buildPopperTrigger` 之新 `ev` 方法在修前不存在,該檔以真瀏覽器頁內之普通物件 vo 驅動,修前多數案必紅,但其鑑別力以 `mutcheck` 之變異為準,不以修前紅為鑑別證據):三檔共 112 案(`unit-buildPopperTrigger` 75、`e2e-tooltipTouch` 20、`e2e-tooltipKeyboard` 17)於修前 21 綠 91 紅(依序 15 綠 60 紅、4 綠 16 紅、2 綠 15 紅);綠者為「不得改變」之回歸案(滑鼠懸停與滾輪、彈窗觸控與滑鼠開啟關閉、滑鼠點擊焦點無外框、合成 `mouseenter`/`mouseleave`)與否定案(預設關閉、不啟動、不處理、銷毀後無殘留;修前無新方法,否定斷言空轉為綠,其鑑別力靠 `mutcheck`)。修後三檔全綠(最終樹各單跑 5 次、全套 `npm test` 連跑 3 次皆 639 passing)。
- 修前實量之行為(供對照):觸控點選會顯示提示窗且不隱藏(補發 `mouseenter`,無 `mouseleave`);連結觸發層點選導覽後提示窗殘留;觸控點選後再觸控捲動,顯示游標補發座標處該列之提示窗;鍵盤聚焦不顯示提示窗;觸發層上 `Enter`/空白鍵不開啟彈窗;`Esc` 不關閉;`triggerTabindex` 不存在(恆為 `0`);觸發層任何情況皆無外框。
- 有效性證明:`mutcheck`(`buildPopper.mjs`,以 `unit-buildPopperTrigger` 判殺;候選 439 個,**抽樣 150 個,非全盤**)第一輪殺 114、存活 36,補案(window 監聽生命週期、計時器殘留、Esc 之 `preventScroll`、指標類型優先序等)後重跑殺 17,餘 19 個為等價(初始欄位刪除、預設值變異、無讀取處之引數、不可達之下限夾取,各附可重跑證據);人工變異(自寫驅動器,錨點置換 43 項:`.vue` 40 項加 `windowScroll` 觸控分支 3 項)殺 42、存活 1 為等價(`.WTooltipTrigger { outline: none }`,Chromium 下不可觀察,保留為不支援 `:focus-visible` 舊瀏覽器之後備)。數字與摘要行見 `sgud/state/state.md` 最近一次驗證。
- 第 2 輪(R-TRG-EDITABLE,2026-12-18 實測)修前紅:修前 = 第 1 輪之 `src`(以 `W_SRC_DIR` 指向其副本),最終測試檔 `e2e-tooltipKeyboard` 30 案修前 19 綠 11 紅(新增 13 案中 11 紅;綠 2 案為回歸守門:`editable` 恆為 true 時各只發出一次 `show` 與 `hide`、WShellEllipse 無提示文字圖示之 Tab 加 `Enter`),`unit-buildPopperTrigger` 87 案修前 75 綠 12 紅(新方法 `ev.evEditableOff` 修前不存在)。修後 `e2e-tooltipKeyboard` 30、`unit-buildPopperTrigger` 87、`unit-buildPopper` 15 各單跑 5 次全綠,全套 `npm test` 664 passing(第 1 輪 639 + 新增 25)。
- 第 2 輪有效性證明:`mutcheck`(`buildPopper.mjs`,以 `unit-buildPopperTrigger` 判殺,以 `--at` **限定於新增之 `evEditableOff` 與其匯出行,非全檔**)`killed 11/15 survived 4`;存活 4 個:1 個等價(`displayPopper(from)` 之 `from` 引數,函數本體不讀它)、3 個為 `ev.emit(evNameValue, false)` 之刪除與引數變異,補「回傳物件之 `input` 事件與 `vo.$emit` 同發」一案後重跑殺 3/3。人工變異(錨點置換,`WTooltip.vue`、`WShellEllipse.vue` 與 `buildPopper.mjs` 共 20 項)殺 20/20(最終程式上只跑新增之案亦殺 20/20);`mutcheck` 不產生賦值敘述刪除與 `if` 守門整段刪除之變異,該類改以人工變異補(`feedback` 已記)。以探針實測 Chromium 於 `tabindex` 移除後下一幀送出 `blur` 與 `focusout`(焦點落至 `body`),故 `evEditableOff` 之狀態清除只負責 `focusout` 送出前之空窗與不送出之引擎,不假設瀏覽器不送。

### 11.4 已知限制(文件化,不修)

- 鍵盤開啟之彈窗,焦點移入內容、Tab 循環與關閉後交回,已於第十二節實作(2026-12-18 cv1353);滑鼠、觸控與程式開啟者仍不移焦。
- `WSegmentsVertical` 之觸發內容有自身 `@click`:鍵盤 `Enter`/空白鍵只開啟其彈窗,不執行該 `@click`(R-TRG-KEY 以 `target` 為觸發層本身時才處理,且只呼叫彈窗開啟)。
- 觸發層內含文字輸入框者,滑鼠點擊輸入框即取得焦點且 `:focus-visible` 為真(輸入框恆為真),提示窗於聚焦期間顯示,為 R-TRG-FOCUS 之結果。
- 長按連結(`<a href>`)時瀏覽器顯示其連結選單,不處理;`-webkit-touch-callout` 於 Chromium 不支援,僅 iOS Safari 有效(Chromium 內不可觀察,測試只斷言 `user-select`)。內部元件一律不啟用長按(裝置相依未實測;只有圖示之按鈕在觸控裝置上將無法看到其說明;主控 2026-12-18 裁定:維持不啟用,是否提供穿透選項待使用端有需求再議)。
- `Esc` 與指標類型追蹤之模組層監聽,對下游以自有 `vo` 呼叫 `buildPopper` 者同樣生效(R-TRG-COMPAT),下游使用者可觀察到之改變:提示窗與彈窗可由 `Esc` 關閉;觸控點選不再顯示提示窗。
- `WButtonChip` 原框層之正整數 `tabindex` 已移除(第十二節 R-KB-ORDER,2026-12-18 cv1353)。
- 觸控 `touch` 與 `pen`:`pen` 視同滑鼠(有懸停);尚未以實機驗證 `pen`。
- 觸控長按(`touchLongPress`)之計時只在放開(`pointerup`、`pointercancel`)或捲動(瀏覽器於起捲時對該觸控發出 `pointercancel`)時取消:手指按下後不捲動而滑出觸發層,按滿 `touchLongPressTime` 仍會顯示(與 MUI 之長按一致;滑出時之取消不處理,選用功能、預設關閉;主控 2026-12-18 裁定:維持,已文件化)。
- 滑鼠 `hover` 之去重(R-TRG-DEDUP)只涵蓋「指標事件先行、相容事件補發」之順序(Chromium 實測);無 `pointer` 事件而僅有 `mouse` 事件之環境,各相容事件逐次處理,與修前行為同。
- 混合裝置:真滑鼠停在某列、再以觸控捲動頁面時,`windowScroll` 之觸控分支只隱藏已顯示者、不依游標座標重判;但瀏覽器於捲動後會依停留之滑鼠位置補發一次滑鼠移動(`pointerover` 等,`pointerType` 為 `mouse`),以更新游標下之列,其後該列之提示窗依滑鼠照常顯示(滑鼠確在其上,屬滑鼠行為,非缺陷)。補發之時點隨負載而異(無負載時未於 3 秒內觀察到;6 個忙迴圈行程之負載下於捲動後約 370 ms 觀察到),故測試不得以真滑鼠位置斷言「觸控捲動後無任何提示窗」,`e2e-tooltipTouch` 該案以合成滑鼠事件送出(瀏覽器無滑鼠位置可補發)。

## 十二、鍵盤可及性:停駐點、啟動鍵、焦點輪廓與彈窗焦點

> 狀態:**生效**(2026-12-18 cv1353,Gitea #353 與排程第 1318 項①;晚於 2.5.108。同日 cv1361 排程第 1361、1362 項補 12.4 全部項目、WDialog 對話框範式與自製控制項之啟動鍵共用模組;晚於 2.5.110)。依據:WAI-ARIA APG 之 button、checkbox 與 dialog 範式、WCAG 2.2 SC 2.1.1(鍵盤)、2.4.3(焦點順序)與 2.4.7(焦點可見)。要求:滑鼠與觸控之點擊、關閉、拖曳排序、彈窗開啟與點外面關閉不得改變(cv1361 明定之改變列於 `README.md` 〈Breaking changes〉)。

### 12.1 單一擁有者與站點全集

- 自製控制項之啟動鍵(空白鍵;`Enter` 由選項決定)與「未帶修飾鍵且非組字中」之判定:單一擁有者 `src/js/evKeydownActivate.mjs`(`evKeydownActivate`、`isPlainKey`)。使用者:WButtonChip、WButtonCircle、WCheckbox、WImageCascading、WImageViewer、WShellEllipse、WTextSuggestCore、WTreeIconCheckbox、WTreeIconToggle。新增自製可點控制項一律呼叫它,不另寫 `keydown` 判定。
- 對話框之焦點處理:單一擁有者 `src/js/popupKeyboardFocus.mjs`(`createDialogKeyboardFocus`;Tab 循環 `cycleTab` 與彈窗共用),只由 `WDialog.vue` 使用(WConfirm 等以 WDialog 組成者一併生效)。
- `Esc` 註冊表:單一擁有者 `src/js/buildPopper.mjs`(`acquireEsc`、`releaseEsc`),提示窗、彈窗(經 `buildPopper`)與 WDialog 共用。
- WButtonChip 之停駐點、空白鍵與焦點輪廓:`src/components/WButtonChip.vue`(可點層 `.WButtonChipBtn`、關閉鈕 `.WButtonChipClose`、方法 `evKeydownSpace`、`evKeyupEnter`、`evClickLayer`)。
- 鍵盤開啟彈窗之焦點處理:單一擁有者 `src/js/popupKeyboardFocus.mjs`(`createPopupKeyboardFocus`),只由 `WPopup.vue` 使用(事件送入:觸發層之 `keydown`、`keyup`、`click`、`pointerdown` 捕獲與彈窗之 `show`、`hide`)。以 WPopup 組成者一併生效:WColorSelect、WPopupEditText、WSegmentsVertical、WTextSuggestCore(WTextSelect、WTextSuggest、WTimeminuteCore)、WTimedayCore(WTimeday 與 WTimeminute 系列)、WTree。
- 盤點指令(2026-12-18 實跑;新增停駐點或啟動鍵前先跑,命中 0 或遠多於所列者是指令寫錯):

| 範圍 | 指令 | 命中 |
|---|---|---|
| 正整數 tabindex(R-KB-ORDER) | `git grep -nE "tabindex=\"[1-9]" -- src` | 0 筆 |
| 帶 `tabindex` 之元件 | `git grep -liE "tabindex" -- "src/components/W*.vue"` | 12 檔(WButtonChip、WButtonCircle、WCheckbox、WDialog、WImageCascading、WImageViewer、WPopup、WShellEllipse、WTextSuggestCore、WTooltip、WTreeIconCheckbox、WTreeIconToggle;WPopup 只有 `triggerTabindex` 轉傳與註解) |
| 鍵盤事件綁定 | `git grep -nE "@(keydown\|keyup)" -- "src/components/W*.vue"` | 27 筆、14 檔(含無 `tabindex` 之 WIcon、WTextCore、WTextareaCore) |
| 焦點輪廓 | `git grep -cE "focus-visible" -- "src/components/W*.vue"` | 12 檔:WButtonChip 3、WButtonCircle 4、WCheckbox 2、WDialog 1、WImageCascading 2、WImageViewer 2、WPopup 1、WShellEllipse 2、WTextSuggestCore 2、WTooltip 3、WTreeIconCheckbox 2、WTreeIconToggle 2 |
| 啟動鍵模組之呼叫點(R-KB-ACTIVATE) | `git grep -n "evKeydownActivate(" -- src` | 10 筆(定義 1、呼叫 9:上列使用者各 1) |
| 彈窗焦點處理之使用點 | `git grep -n "createPopupKeyboardFocus" -- src` | 5 筆(`src/js/popupKeyboardFocus.mjs` 3:模組頂註解、定義、匯出;`WPopup.vue` 2:匯入與呼叫) |
| 對話框焦點處理之使用點 | `git grep -n "createDialogKeyboardFocus" -- src` | 5 筆(`src/js/popupKeyboardFocus.mjs` 3:模組頂註解、定義、匯出;`WDialog.vue` 2) |
| `Esc` 註冊點 | `git grep -nE "acquireEsc\(\|releaseEsc\(" -- src` | 5 筆(`WDialog.vue` 3、`buildPopper.mjs` 2) |

### 12.2 規則

| 規則 | 內容 |
|---|---|
| **R-KB-ORDER** | 元件之停駐點不得使用正整數 `tabindex`,Tab 序依文件順序(使用者經 `triggerTabindex` 自行給定者除外)。 |
| **R-KB-CHIPKEY** | WButtonChip 可點層與關閉鈕:`Enter`(`keyup.enter`,改前即有)與空白鍵(`keydown`)皆啟動一次;空白鍵 `preventDefault`(不捲動頁面);按住重複不再啟動;帶 `alt`、`ctrl`、`meta` 或輸入法組字中不處理;事件目標不是該層本身(slot 內之輸入框等)不處理。停用時 `preventDefault` 但不啟動(照 `clickBtn`、`clickClose` 之守衛)。 |
| **R-KB-CHIPOUTLINE** | 鍵盤焦點(`:focus-visible`)顯示 `2px solid #1e88e5`、`outline-offset: 1px`(同 `.WTooltipTrigger`),滑鼠點擊無輪廓;基底規則寫 `outline: 2px none #1e88e5`(元件有 `transition: all 0.3s`,否則聚焦瞬間閃黑色 3px)。輪廓色與 chip 底色無關;關閉鈕位於深色或藍色底上,另加白色內環 `box-shadow: 0 0 0 1px #fff` 與 `border-radius: 50%`。WButtonChip 無焦點外觀之屬性,不套用 WButtonCircle 之焦點色規則。 |
| **R-KB-POPUP-OPEN** | 只有**鍵盤開啟**者移焦:觸發層內以 `Enter`、空白鍵(`keydown` 目標非文字輸入處)或鍵盤產生之 `click`(`detail` 為 0、`isTrusted` 為真且焦點在觸發層內;程式呼叫 `click()` 者不算)啟動,而彈窗於該鍵仍按住時或放開後 1000 毫秒內顯示者。移焦延至啟動鍵放開後,使新焦點元素不收到該鍵之 `keyup`。內容於顯示事件前已自行取得焦點者(如組件掛載時 `focus({ preventScroll: true })`)仍屬鍵盤開啟,保留其焦點。移至內容第一個可由 Tab 到達之元素(依瀏覽器之 Tab 順序);內容已自行取得焦點、或使用者已移往他處者不移;於 `transitionTime + 100` 毫秒內無可聚焦元素者移至內容容器(設 `tabindex="-1"` 與 `.WPopupContentFocus` 輪廓)。滑鼠、觸控與程式(`value`)開啟者不移焦。 |
| **R-KB-POPUP-TRAP** | 鍵盤開啟者,`Tab`、`Shift+Tab` 於內容內循環;內容無可停駐處時 `Tab` 留在容器。同組 radio(同 `name` 且同 `form`)視為一個停駐點(已勾選者,無勾選者取第一個,同瀏覽器之行為);內容含正整數 `tabindex` 者每次 `Tab` 皆由處理器依內容之順序循環(瀏覽器之順序為全頁正整數先走完,邊界攔截圈不住)。 |
| **R-KB-POPUP-RETURN** | 鍵盤開啟者於關閉時(`Esc`、點外面、內容自行關閉、`value` 改 false)焦點交回觸發層;焦點已移往觸發層與內容以外者(如點擊外部可聚焦元素)不搶。交回目標是觸發層本身(觸發層不可聚焦時為其內第一個可聚焦元素),不是開啟時觸發層內之某個按鈕。 |
| **R-KB-ACTIVATE** | 自製可點控制項:`Enter` 與空白鍵皆啟動。空白鍵走 `keydown`,經 `evKeydownActivate`:只處理焦點所在元素本身之事件(`anyTarget` 者除外,WShellEllipse 之提示觸發區位於圖示層內);帶 `alt`、`ctrl`、`meta` 或輸入法組字中不處理;`preventDefault`(不捲動);按住之重複事件不再啟動;停用時不啟動而仍阻止捲動(由各元件之啟動函數守衛)。`Enter` 依各元件既有寫法(`keyup.enter`;WCheckbox 改前無任何鍵盤操作,與空白鍵同走 `keydown`)。**WCheckbox 以 `Enter` 亦切換**:原生 checkbox 只以空白鍵切換,其 `Enter` 為表單送出;本元件非表單控制項、無送出語意,且套件內同性質之 WTreeIconCheckbox 以 `Enter` 切換,取一致。WImageCascading 之 `Enter` 綁於停駐之卡片(不綁於不可聚焦之 `img`)。 |
| **R-KB-FOCUSVIS** | 焦點之視覺只在鍵盤焦點(`:focus-visible`)出現:套件焦點色輪廓 `2px solid #1e88e5`,被裁切者內縮(`outline-offset: -2px`:WTreeIconCheckbox、WTreeIconToggle、WTextSuggestCore 之項目、WDialog 本體與內容區),其餘 `1px`;基底寫 `outline: 2px none #1e88e5`(避免 `transition: all` 之閃爍),內聯樣式不得設 `outline`。以底色或圖示色表示焦點者(WButtonCircle 之 `*Focus` 屬性、WTextSuggestCore 之項目)保留其色並加輪廓,亦只在鍵盤焦點套用(依 skill 之同類一致原則:套件內 WButtonChip、WTooltip、WPopup 皆為鍵盤焦點限定;且 WDialog 滑鼠開啟即移焦,若沿用任意焦點會使儲存鈕以焦點色呈現)。本條之基底寫法及於上列元件;WTooltip 觸發層(`.WTooltipTrigger`,R-TRG-*)基底為 `outline: none`、只於 `:focus-visible` 給輪廓,呈現相同。 |
| **R-KB-DIALOG-OPEN** | WDialog 開啟(不限滑鼠、鍵盤或程式)即移焦:本體(`.WDialogPanel`)內第一個可 Tab 元素;無可 Tab 元素於 300 毫秒內仍無者、或觸控裝置(`pointer: coarse`)上第一個為文字輸入框者移至本體(`tabindex="-1"`,鍵盤開啟者顯示焦點輪廓);第一個可 Tab 元素不在可視範圍內者移至內容捲動區(`.WDialogContent`,同樣 `tabindex="-1"` 與輪廓,方向鍵可捲動閱讀;該元素不在內容區者,如標題列超出視窗,移至本體),其後 `Tab` 移至第一個可 Tab 元素並捲入視野;內容已自行取得焦點、或程式/使用者已移往他處者不搶。移焦不捲動內容或頁面。「可視範圍」＝該元素之中心點位於屏蔽層(＝視窗可視區)內,且位於兩者之間每個裁切容器(`overflowX`／`overflowY` 非 `visible`,含本體與內容捲動容器)之矩形內;不計元素間遮蔽。彈窗可寬或高於視窗(如 `minWidth` 大於視窗寬而 `autoFullscreenWhenNarrow` 為 false),故外框用屏蔽層而非本體。移焦當下判一次,開啟過場落定(`state` 為 `opened`)時對自動聚焦且仍持焦點者覆核一次(此時內容高度上限等版面已定),不在範圍者改聚焦內容區或本體(同上);其後之尺寸或版面改變不再移焦。目的:長內容下方之按鈕不因開啟即取得焦點而被 `Enter` 啟動於視野之外(WAI-ARIA APG dialog 範式:長內容宜先聚焦內容起點)。開啟時仍按住之 `Enter`/空白鍵(重複與放開事件)不作用於彈窗內。本體帶 `role="dialog"`、`aria-modal="true"`,有 `title` 者帶 `aria-label`。無開啟者(開啟當下焦點在 `body`)且本頁尚無任何鍵盤操作者(如載入即顯示)移至本體並指定 `focusVisible: false`:瀏覽器於此時之程式移焦視為鍵盤聚焦,移至首個按鈕會於無人操作下顯示其輪廓與提示窗,且移出游標後提示窗不消失(`e2e-hover` WDialog 儲存鈕案曾因此轉紅)。 |
| **R-KB-DIALOG-TRAP** | `Tab`、`Shift+Tab` 於最上層 WDialog 本體內循環(焦點在本體、屏蔽層或 `body` 時介入;在本體外之浮層者不介入);WDialog 間以 z-index 判最上層。 |
| **R-KB-DIALOG-ESC** | `Esc` 依既有可關閉條件:有內建關閉鈕(`hasCloseBtn`)者同按下關閉鈕(含 `closeWithInterceptor`、`click-close`),無關閉鈕之非強制模式同點擊外部(只 `update:show`),強制模式且無關閉鈕者(含 WConfirm)不動作;按住之重複事件不處理;提示窗先於對話框(R-TRG-ESC②);彈窗與 WDialog 依 z-index 只處理最上層;圖片瀏覽器(viewerjs)顯示中或事件來自其內時不處理。 |
| **R-KB-DIALOG-RETURN** | 關閉(任何方式,含 `v-if` 拆除)後,焦點落在 `body` 時交回開啟者(開啟當下之焦點元素);任一 `Enter` 或空白鍵仍按住者(含對話框開啟前即已按住;按鍵狀態由模組層追蹤,視窗失焦即清除)待全部放開或視窗失焦後才交回,免開啟者收到放開或重複事件而再次啟動。交回未完成前又開啟之對話框(開啟當下焦點在 `body`,如以一對話框之按鈕關閉自身並開啟另一個)承接其開啟者候選,最後關閉時回到原開啟者。開啟者位於另一對話框內者一併記其開啟者候選(逐層往上),交回時取首個仍顯示者(開啟者已移除或隱藏,如位於已關閉之另一對話框內);焦點已移往他處者不搶。交回不捲動頁面。 |
| **R-KB-CHIPSLOT** | WButtonChip 可點層:`Enter`(`keyup`)只處理焦點在本層、未帶 `alt`/`ctrl`/`meta` 且非組字中者;`click` 之事件路徑上有控制項(`selControl`:連結、按鈕、表單控制項、`label`、`summary`、媒體控制列、帶 `tabindex`、`contenteditable`、常見 ARIA 角色)者不視為點擊 chip,提示觸發區(`.WTooltipTrigger`)除外。 |
| **R-KB-CHIPCLOSE** | 關閉鈕之啟動條件同可點層(`clickBtn`):`editable`、非 `isProging`、非 `loadingTrans`;`editable` 為 false 時可點層不帶 `tabindex`。 |

### 12.3 規則 → 測試

| 規則 | 測試 |
|---|---|
| R-KB-ORDER、R-KB-CHIPKEY、R-KB-CHIPOUTLINE、拖曳與滑鼠不變 | `e2e-buttonChipKeyboard`(頁首起之 Tab 序、無正整數 tabindex、`Enter` 與空白鍵〔含停用、按住、修飾鍵、輸入法組字中、slot 輸入框〕、輪廓與關閉鈕白色內環、WGroupTags 之滑鼠與觸控拖曳、滑鼠與鍵盤移除)、`e2e-tooltipKeyboard`(內部組件停駐點) |
| R-KB-POPUP-* | `e2e-popupKeyboardFocus`(真鍵盤開啟、Tab 循環、`Esc` 與點外面交回、內容自行關閉、巢狀、WTextSelect、WPopupEditText、WTextSuggest 之輸入框、輔助技術之虛擬點擊、啟動鍵未開啟後以滑鼠右鍵開啟(不產生 `click`)、滑鼠／觸控／程式不變)、`unit-popupKeyboardFocus`(判定邊界:按住與 1000 毫秒、`detail`、修飾鍵、重試上限、Tab 順序) |
| R-KB-ACTIVATE、R-KB-FOCUSVIS | `unit-evKeydownActivate`(判定之邊界)、`e2e-keyboardActivation`(WCheckbox、WImageCascading、WImageViewer、WButtonCircle、WShellEllipse、WTreeIconCheckbox、WTreeIconToggle、WTextSelect 之清單項目;各:Tab 停駐、`Enter`/空白鍵、停用、按住、修飾鍵與組字中、輪廓僅鍵盤焦點、滑鼠行為不變)、`e2e-buttonChipKeyboard`(WButtonChip) |
| R-KB-DIALOG-* | `e2e-dialogKeyboard`(開啟移焦、第一個可 Tab 元素不在可視範圍內〔長內容、各邊界、版面後定、只覆核開啟當次〕、按住啟動鍵、`v-if` 掛載、內容自行聚焦、無可聚焦元素、Tab 循環、遮罩與空白處點擊後 Tab、各種 `Esc`、內外層與彈窗/圖片瀏覽器之層級、交回焦點、觸控裝置、滑鼠行為不變、WConfirm) |
| R-KB-CHIPSLOT、R-KB-CHIPCLOSE | `e2e-buttonChipKeyboard`(`loading與prog中之關閉鈕`、`slot內控制項與可點層之Enter守衛`、`editable` 為 false 之停駐點) |

### 12.4 盤點所得之不一致(cv1353 盤點;cv1361 全部處理完畢)

「現況」為改前(2.5.110)實測(Chromium);「處置」行號為撰寫時之值:

| 檔 | 改前現況 | 處置 | 測試 |
|---|---|---|---|
| `WCheckbox.vue` | `tabindex="0"`,`Enter` 與空白鍵皆無反應 | 已處理:`WCheckbox.vue:267-268`(`Enter` 與空白鍵切換)、CSS `:316-323`(R-KB-ACTIVATE、R-KB-FOCUSVIS) | `e2e-keyboardActivation`「WCheckbox」5 案 |
| `WDialog.vue` | 遮罩 `tabindex="0"`,無鍵盤處理:`Esc` 不關閉、開啟後焦點留在開啟者 | 已處理:`WDialog.vue:51-54`(`role`)、`:534-563`、`:582-597`、`:780-814`;`popupKeyboardFocus.mjs:73-393`(含 `isInView`;R-KB-DIALOG-*) | `e2e-dialogKeyboard` 79 案 |
| `WImageCascading.vue` | `keyup.enter` 綁在不可聚焦之 `img`,`Enter` 無反應;空白鍵捲動頁面;無焦點輪廓 | 已處理:`WImageCascading.vue:30-31`、`:561-580`、CSS `:623-630` | `e2e-keyboardActivation`「WImageCascading」5 案 |
| `WImageViewer.vue` | 空白鍵捲動頁面;無焦點輪廓 | 已處理:`WImageViewer.vue:20`、`:121-123`、CSS `:150-157` | 同上「WImageViewer」3 案 |
| `WButtonCircle.vue` | 空白鍵捲動頁面;焦點色不分鍵盤或滑鼠 | 已處理:`WButtonCircle.vue:31`、`:34`、`:599-610`、CSS `:715-722` | 同上「WButtonCircle」4 案 |
| `WShellEllipse.vue` | 空白鍵捲動、無焦點輪廓;`editable` 為 false 仍為停駐點 | 已處理:`WShellEllipse.vue:29-31`、`:43`、`:78-80`、`:95`、`:471-476`、CSS `:539-546` | 同上「WShellEllipse」4 案 |
| `WTreeIconCheckbox.vue`、`WTreeIconToggle.vue` | 空白鍵捲動、無焦點輪廓 | 已處理:`WTreeIconCheckbox.vue:10`、`:173-175`;`WTreeIconToggle.vue:11`、`:202-204`;CSS 內縮 | 同上「WTreeIconCheckbox與WTreeIconToggle」4 案 |
| `WTextSuggestCore.vue` | 項目空白鍵捲動且未選取;以底色表示焦點(任意焦點) | 已處理:`WTextSuggestCore.vue:98`、`:581-585`、CSS `:685-700`(底色改由 `:focus-visible` 之 CSS 套用,不受重繪影響) | 同上「WTextSuggestCore清單項目」3 案 |
| `WButtonChip.vue` | `editable` 為 false 時可點層仍為停駐點 | 已處理:`WButtonChip.vue:32`(R-KB-CHIPCLOSE) | `e2e-buttonChipKeyboard`「Tab順序」 |
| `WButtonChip.vue`(`clickClose`) | 關閉鈕不檢 `loading`／`prog` | 已處理:`WButtonChip.vue:1052-1057` | 同上「loading與prog中之關閉鈕」3 案 |
| `WButtonChip.vue`(可點層) | `Enter`、`click` 不判事件目標,`Enter` 不判修飾鍵與組字中 | 已處理:`WButtonChip.vue:36`、`:38`、`:1020-1038`(R-KB-CHIPSLOT) | 同上「slot內控制項與可點層之Enter守衛」3 案 |

### 12.5 已知限制(文件化,不修)

- 時間選擇類(WTimeday 系)之彈窗內容無可由 Tab 到達之元素,鍵盤開啟時焦點停在內容容器、`Tab` 不離開,以 `Esc` 關閉;日曆格之鍵盤操作不在本次範圍。
- 交回目標是觸發層:觸發 slot 內之按鈕開啟彈窗者,關閉後焦點落在外層觸發層而非該按鈕。
- 巢狀彈窗內層剛關閉約 200 毫秒內再按一次 `Esc` 不被處理(改前以滑鼠開啟之巢狀彈窗即如此;`e2e-popupKeyboardFocus` 該案以等待 600 毫秒避開)。
- 自訂 `paddingStyle` 垂直為 0 且帶關閉鈕之 chip,關閉鈕輪廓會被可點層裁切(本套件內帶關閉鈕者僅 WGroupTags,垂直為 3)。
- 鍵盤開啟後於彈窗外之空白處點擊關閉,焦點交回觸發層並顯示鍵盤焦點外框。
- 彈窗內容內之 shadow DOM 與 `iframe`:停駐點清單只取內容之一般 DOM,`Tab` 監聽不及於 `iframe` 文件;內容只有 shadow DOM 內之控制項者,焦點停在容器且 `Tab` 不離開;焦點進入 `iframe` 後可由其內之 `Tab` 離開內容。
- 內容組件以未帶 `preventScroll` 之 `focus()` 在掛載時聚焦者,瀏覽器會先捲動頁面至尚未定位之彈窗,彈窗隨即因觸發層離開視窗而隱藏(與鍵盤焦點處理無關,改前即如此)。
- (cv1361)WDialog 內以滑鼠開啟之彈窗,其內按 `Tab` 依瀏覽器順序離開(對話框之 `Tab` 循環只在焦點位於對話框或 `body` 時介入)。
- (cv1361)滑鼠開啟之對話框移焦於第一個可 Tab 元素(標題列有儲存鈕者即儲存鈕;不在可視範圍者移至內容區,見 R-KB-DIALOG-OPEN),其後按 `Enter` 即作用於該鈕(dialog 範式;行為改變列於 `README.md`)。
- (cv1361b)R-KB-DIALOG-OPEN 之「可視範圍」只在移焦當下與開啟過場落定時判定;其後才定版面之內容(如開啟完成後非同步載入使按鈕移出視野)不再移焦。以元素中心點判定,不計元素間遮蔽(固定定位之覆蓋列等)。
- (cv1361)各元件既有之 `keyup.enter`(WButtonCircle、WShellEllipse、WTreeIcon*、WImageViewer、WTextSuggestCore)不判修飾鍵與組字中(改前即如此;空白鍵之判定則依 R-KB-ACTIVATE)。
- (cv1361)`editable` 為 false 之 WCheckbox、WButtonCircle、WTreeIconCheckbox、WTreeIconToggle 與 WButtonChip 之關閉鈕仍為停駐點(本次任務只指定 WShellEllipse 與 WButtonChip 可點層)。
- (cv1361)WImageCascading 卡片內之唯讀輸入框無焦點輪廓(改前即如此)。
- (cv1361)不支援 `:focus-visible` 之舊版瀏覽器:各元件之焦點輪廓不呈現,`WButtonCircle` 之焦點色照舊於任意焦點呈現(`evFocus` 之 `matches` 拋錯時視為鍵盤焦點)。
- (cv1361)`v-if` 對話框以 `keydown` 建立且開啟者同時被移除者,無可交回之目標,焦點留在 `body`。

### 12.6 變更紀錄

- 2026-12-19(cv1361):本節 R-KB-* 新增(改前基準 2.5.110)。
- 2026-12-19(cv1361b):R-KB-DIALOG-OPEN 改:第一個可 Tab 元素不在可視範圍內者移至內容捲動區(原為移至該元素而不捲動);開啟過場落定時覆核一次。依據:`Enter` 會啟動看不見之按鈕。
