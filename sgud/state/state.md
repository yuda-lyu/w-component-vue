# 現況

本檔記當前已開發功能之最新狀態(各功能做到哪裡、對應之規則帳本條目與測試檔、已知缺口與待辦、最近一次驗證或發布之版本),只記現況、不寫過程(過程見 `sgud/exp/experience.md`)。與 `sgud/rule/rulebook.md` 比對即知尚未做到者。

- 套件版本:`package.json` 現為 2.5.110(HEAD `8500378195`;cv1361 一輪晚於此版,未改版、未 commit、未發布);先前記載:2.5.108(HEAD `f401c6291d`,含下列各輪至 cv347b 之內容;2.5.107 之提交為 `8f3d176e7b`,含 2026-12-17 排程第 1279 項之 `src/js` 四檔;2026-12-17 排程第 1312 項(cv347,WTooltip／WPopup 觸發層)一輪及其 2026-12-18 第 2 輪(cv347b,`editable` 為 false 之處理)同未改版、未 commit、未發布;cv333 一輪含於 2.5.104,`WPanelScrollyCore` 一輪含於 2.5.105;此前各輪含於 2.5.103 或更早,首發版本未逐一核對)
- 相依:`wsemi` ^1.9.116(自有套件,從 Verdaccio 取得;dayjs 與 `lodash-es` 由 wsemi 提供,本套件不宣告,`WTree.vue` 與 `src/js/isPropUnchanged.mjs` 皆以 `lodash-es/isEqual.js` 匯入,表格類四檔以 `lodash-es/get.js`、`size.js`、`join.js`、`values.js` 匯入)、dev:`w-package-tools` ^1.1.40、`w-playwright` ^1.0.15(測試啟動 Chromium 之唯一途徑,2026-11-13 起;`w-package-tools-e2e` 已移除)、`w-screenctl` ^1.0.99(皆為 2026-12-14 已安裝版);本套件不宣告 `playwright`／`playwright-core`
- 最近一次驗證:2026-12-19 cv1361b(鍵盤可及性補齊 cv1361 之收尾;規則帳本十二 12.4)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **871 passing／0 failing／0 pending**(改前基線 750 + 新增 121 案:`e2e-dialogKeyboard` 79、`e2e-keyboardActivation` 28、`e2e-buttonChipKeyboard` 增 7、`unit-evKeydownActivate` 7);`e2e-dialogKeyboard` 單跑 5 次皆 79 passing;eslint 對 20 個改動與新增之程式檔 0 problems;機械變異(`mutcheck`):`buildPopper.mjs` 全部改動行 31 個殺 21、存活 10(皆等價);對話框可視範圍之改動行 `[mutcheck] killed 77/83 survived 6 timeout 0 invalid 0 base-reds 0 time 50m11s crash-only 0 lingered 0`,4 個補案後重跑殺 4/4、2 個等價,外框改後之行 28/28,不可視範圍之落點改為內容區後之改動行 6/6;cv1361 之部分:`.vue` 改動點 37 項殺 32(1 等價、1 移除重複碼、3 補案)、`evKeydownActivate.mjs` 34/34、`popupKeyboardFocus.mjs` 共用段 75/76、彈窗段 5/5、對話框段抽樣 56/295 殺 35、存活者針對性重跑 14 項殺 13(餘 1 補案);既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv1361-修正報告.md`、`cv1361b-修正報告.md`)
- 前一輪驗證:2026-12-18 cv1353(Gitea #353,WButtonChip 鍵盤操作與 WPopup 鍵盤開啟之焦點;規則帳本十二)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **750 passing／0 failing／0 pending**(改前基線 664 + 新增 86 案:`e2e-buttonChipKeyboard` 21、`e2e-popupKeyboardFocus` 27、`unit-popupKeyboardFocus` 38);三個新測試檔與改動之 `e2e-tooltipKeyboard` 各單跑 5 次(`unit-popupKeyboardFocus` 另 15 次)全綠;修前(HEAD 之 `src` 副本,`W_SRC_DIR`)`e2e-buttonChipKeyboard` 11 綠 10 紅、`e2e-popupKeyboardFocus` 5 綠 22 紅、`e2e-tooltipKeyboard` 29 綠 1 紅;eslint 對 9 個改動與新增之程式檔 0 problems;機械變異(`mutcheck`,`src/js/popupKeyboardFocus.mjs` 全檔)`[mutcheck] killed 354/363 survived 9 timeout 0 invalid 0 base-reds 0 time 25m43s crash-only 0 lingered 0`,補 2 案後重跑 `[mutcheck] killed 5/9 survived 4 timeout 0 invalid 0 base-reds 0 time 1m16s crash-only 0 lingered 0 gone 0`,合計殺 359、存活 4 皆等價;`.vue` 改動點以 `dist` 壓縮碼唯一錨點置換 27 項殺 26、存活 1(銷毀時拆除,等價);外部審查 1 家(C 階 Console,`deepseek-v4.1-flash-free` high)14 條;既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv1353-修正報告.md`)
- 前一輪驗證:2026-12-18 第 2 輪 cv347b(Gitea #347 之續,`editable` 為 false 時觸發層不佔 Tab 停駐點、轉 false 時收回顯示中之提示窗與彈窗;規則帳本 R-TRG-EDITABLE)——全套 `npm test`(`quiet-run --lock`)1 次 **664 passing／0 failing／0 pending**(2m;第 1 輪 639 + 新增 25 案:`unit-buildPopperTrigger` 12、`e2e-tooltipKeyboard` 13);三個改動之測試檔(`e2e-tooltipKeyboard` 30、`unit-buildPopperTrigger` 87、`unit-buildPopper` 15)各單跑 5 次全綠;修前(第 1 輪之 `src`)`e2e-tooltipKeyboard` 19 綠 11 紅、`unit-buildPopperTrigger` 75 綠 12 紅;eslint 對 9 個改動與新增之檔 0 problems;機械變異(`mutcheck`,`buildPopper.mjs` 限定於新增函式,非全檔)`[mutcheck] killed 11/15 survived 4 timeout 0 invalid 0 base-reds 0 time 6m52s crash-only 0 lingered 0`,存活 1 等價(`displayPopper(from)` 之 `from` 不被讀),3 個補一案後重跑 `[mutcheck] killed 3/3 survived 0 timeout 0 invalid 0 base-reds 0 time 1m43s crash-only 0 lingered 0 gone 0`;人工變異(錨點置換 20 項,涵蓋 `WTooltip.vue`、`WShellEllipse.vue`、`buildPopper.mjs`)`[vuemut] killed 20/20 survived 0 error 0`;探針實測 Chromium 於 `tabindex` 移除後下一幀送 `blur`/`focusout`;外審本輪未派;既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv347b-修正報告.md`)
- 前一輪驗證:2026-12-17 至 18 排程第 1312 項(cv347,Gitea #347,WTooltip／WPopup 觸發層:`triggerTabindex` 選項、鍵盤操作與 Esc、鍵盤焦點外框、觸控處理與選用之觸控長按;規則帳本十一)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **639 passing／0 failing／0 pending**(改前基線 527 + 新增 112 案:`unit-buildPopperTrigger` 75、`e2e-tooltipTouch` 20、`e2e-tooltipKeyboard` 17);三個新測試檔各單跑 5 次(最終樹)皆全綠;新測試對修前(HEAD 之 `src` 副本,`W_SRC_DIR`)見規則帳本 11.3;eslint 對改動與新增之 `src`、測試、工具共 15 檔 0 problems;機械變異(`mutcheck`,`buildPopper.mjs` 候選 439 個、**抽樣 150 個**〔非全盤〕,以 `unit-buildPopperTrigger` 判殺)第一輪殺 114、存活 36,其中 18 個補案後重跑殺 17,餘 19 個(含重跑仍存之 2 個)判等價並附可重跑之證據(`[mutcheck] killed 114/150 survived 36 timeout 0 invalid 0 base-reds 0 time 32m41s sampled 150/439`;重跑 `killed 17/19 survived 2`);人工變異(錨點置換,自寫驅動器,mutcheck 不支援 `.vue`;`WTooltip.vue`、`WPopup.vue`、`WButtonCircle.vue`、`WButtonChip.vue`、`WTextSuggestCore.vue`、`WShellEllipse.vue` 共 40 項,另 `buildPopper.mjs` 之 `windowScroll` 觸控分支 3 項補驗一案之鑑別力)43 項殺 42、存活 1(`.WTooltipTrigger { outline: none }` 規則,Chromium 下不可觀察,判等價並保留為舊瀏覽器後備);CPU 壓力負載試驗(6 個忙迴圈行程,8 邏輯處理器,三個新測試檔各單跑 5 次共 15 次)全綠,此試驗先發現 `e2e-tooltipTouch` 一案於負載下不穩(真滑鼠停在頁面上時,瀏覽器於捲動後補發滑鼠移動,3 次中紅 2 次),改以合成滑鼠事件後 15 次全綠(規則帳本 11.4 末項);外部審查 1 家(C 階 Console,`deepseek-v4.1-flash-free` high)4 條:屬實 3(2 條已修〔滑鼠進入重複發出 `input`、`wheel` 未追蹤〕、1 條補測試)、部分屬實 1(觸控長按手指滑出不取消,不改、列限制);既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv347-修正報告.md`)
- 前一輪驗證:2026-12-17 排程第 1279 項(新增表格類共用函數 `cvCellText`、`pickRowsByKeys`、`autoComparator`、`filterRowsByAll` 四個公開深層模組,下游兩個表格類自有套件重複複本收斂為單一擁有者;規則帳本十)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **527 passing／0 failing／0 pending**(改前基線 430 + 新增 97 案:`unit-cvCellText` 24、`unit-pickRowsByKeys` 25、`unit-autoComparator` 26、`unit-filterRowsByAll` 22);eslint 對 8 個新檔 0 problems;機械變異(`mutcheck`)4 個 `src/js` 檔 114 個殺 114、存活 0(第一輪 119 個存活 2 個,皆 `filterRowsByAll` 之 `for` 迴圈邊界等價變異,改以 `Array.prototype.filter` 實作後不復存在);同一組 97 案對下游兩份舊複本之函數本體實跑:加固較晚者 92 綠 5 紅(皆自有 `'__proto__'` 案)、較早者 85 綠 12 紅(差異見規則帳本 10.4);rollup 實測使用端只打包被匯入之函數;未跑 e2e(無元件呼叫);既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv1279-修正報告.md`)
- 前一輪驗證:2026-12-14 `WPanelScrollyCore.updateScrollTop` 重疊更新以最後一次為準(規則帳本 9.4,同日 cv333 之後續站點)——全套 `npm test`(`quiet-run --lock`)兩次皆 **430 passing／0 failing／0 pending**(改前基線 406 + 新增 `e2e-scrollyCoreOverlap` 24 案);新測試 24 案對修前(HEAD 之 `src` 副本)13 綠 11 紅(重疊 3 案紅、初始 `scrollTop=200` 單次案綠)、對修後 24/24 綠,最終版重複執行 10 次全綠(前一版 23 案 20 次全綠;閒置負載,未做 CPU 壓力負載試驗);對比方案:只加代號(cv333 作法)13 綠 11 紅(含初始 200 單次案轉紅)、不補發之初版 22 綠 2 紅、待套用期間一律不發出 21 綠 3 紅;自訂手作變異 27 個(`mutcheck --custom`)第一輪殺 26、存活 1(套用後不清除待套用值,因測試父層一律 `.sync` 回寫而不可區分),補「父層不回寫」一案後重跑殺 1/1;eslint 對 `src` 改動檔與新測試檔、測試頁、替身 0 error;多實例共用同一 `.sync scrollTop` 之探針(4 情境 × 重載 3 次)筆數有界、無循環;既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄
- 前一輪驗證:2026-12-14 cv333(`WDrawer` 重疊切換以最後一次為準,同類站點盤點與修正;規則帳本九)——全套 `npm test`(`quiet-run --lock`)**406 passing／0 failing／0 pending**(改前基線 374 案 + 新增 32 案:`e2e-drawerOverlap` 8、`e2e-expandItemOverlap` 4、`e2e-listVerticalOverlap` 5、`e2e-treeDataOverlap` 15);eslint 對 5 個改動之 `src` 檔、4 個新測試檔與 4 個測試頁 0 error;重疊案對修前複本為紅、對修後為綠,順序正常與單次回歸案兩者皆綠(見規則帳本 9.3);代號比對之 14 個手作變異(`mutcheck --custom`,每站點各道比對之刪除與反轉,另 `WJsonView` 解鎖改無條件)第一輪殺 5/14,補 5 案後第二輪**殺 13/14、存活 1(`WJsonView` 第一道比對,終態等價)、逾時 0**;字元級差異核對 5 個 `src` 檔與 `README.md`,僅 `WJsonView.vue` 一處縮排(`finally` 內新增 `if` 之內縮);既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv333-修正報告.md`
- 前一輪驗證:2026-12-13 cpv1141(新增公開深層模組 `src/js/isPropUnchanged.mjs`,下游圖表類套件兩份相同複本收斂之第一階段)——單元測試全套(`test/all.test.mjs` 與全部 `test/unit-*.test.mjs`,`quiet-run --lock`)**233 passing／0 failing**(含新增 `unit-isPropUnchanged` 37 案);新測試對新模組與兩份舊複本皆 37/37;新模組與兩份舊複本於笛卡兒積輸入 3192 筆逐對比對差異 0(比對工具先以 8 個單點變異驗過皆判為不同);機械變異 14 個殺 14、存活 0,另 8 個手作變異皆被新測試殺死;未跑 e2e(無元件呼叫本模組,規則帳本 8.3);既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cpv1141-修正報告.md`
- 前一輪驗證:2026-12-08 wc1208(排程第 920 項,輸入框值檢測改用 wsemi `chkValue`)——改前全套 223 passing／3 failing(3 檔打包失敗:wsemi 1.9.108 已無 `verifyValue`),改後全套 `npm test`(`quiet-run --lock`)兩次皆 **337 passing／0 failing／0 pending**(+ `unit-verifyInputValue` 42 案、`e2e-textVerify` 15 案);改前實作對新測試單元 33 綠 9 紅、e2e 11 綠 4 紅(紅者皆為「判定變嚴」案);逐格對拍 680 格相同 590、變嚴 90;變異 157 個殺 154,存活 3 個等價;`toolg/gDistApp.mjs`、`gDistRollupComps.mjs` 建置成功並以真瀏覽器載入 UMD 驗兩組件後還原產物;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `wc1208-修正報告.md`
- 前一輪驗證:2026-12-04 cv866(排程第 866 項,星期改 wsemi `getDayOfWeek`)——改前全套 263 passing,改後全套 `npm test`(`quiet-run --lock`)**280 passing／0 failing／0 pending**(+ `unit-timedayWeekday` 11 案、`e2e-timeday` 由 15 增為 21 案);改前元件對新測試單元 9 綠 2 紅、e2e 19 綠 2 紅;變異 13 種各至少 1 案轉紅(另 1 種等價);新舊元件彈窗逐像素 320 組相同(超出 0000~9999 之月份矮 6px);以複本建置 `dist` 後 `npm pack` 解開,真瀏覽器載入 UMD 之 89 個元件與現行 `dist` 相同;外審 sol(high)9 條;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv866-修正報告.md`
- 前一輪驗證:2026-12-04 rwcv(排程第 846 項,日曆核心改用 wsemi 日期函數)——改前全套 248 passing,改後全套 `npm test`(`quiet-run --lock`)**263 passing／0 failing／0 pending**(+ `e2e-timeday` 15 案);改前元件對新測試 9 綠 6 紅,13 種變異皆轉紅;新舊元件彈窗逐像素 90 張相同(正對照判異);以複本建置 `dist` 後 `npm pack` 解開,真瀏覽器載入 UMD 之 88 個元件與現行 dist 相同;`e2e-timeday` 連跑 10 次全綠;既有標準圖:本套件無標準圖,0 張改變。
- 前一輪驗證:2026-11-14 wexp430(排程第 430 項第二批之下游調整)——全套 `npm test`(`quiet-run --lock`)**248 passing／0 failing／0 pending**(改前 235 案 + 新增 `e2e-explorerError` 13 案);新測試對修前(HEAD 之 `src`,`git archive` 副本)2 綠 11 紅,對 3 種變異(移除 `$emit`、恆輸出 `console.error`、`console.error` 改 `console.log`)各 6、6、5 案轉紅;eslint 對改動檔(`WExplorer.vue`、新測試檔與測試頁)0 error;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `wexp430-修正報告.md`
- 前一輪驗證:2026-11-13 pm-cv(排程第 442 項遷移輪)——全套 `npm test`(`quiet-run --lock`)**235 passing／0 failing／0 pending**(改前 232 案 + 新增 `unit-launchWiring` 3 案;修前基線只跑不啟動瀏覽器之 7 檔 91 passing);`unit-launchWiring` 對改前之 `e2e-setup.mjs` 3 案全紅、改後全綠,變異(移除 `autoInstall`、`headless: false`)各轉紅;R-PW-ONLY 盤點 `src`、`test`、`toolg` 與 `package.json` 命中 0;測試前後錯誤密碼次數皆 0(本套件只啟動 headless shell);既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `pm-cv-修正報告.md`
- 前一輪驗證:2026-11-02 cv267——全套 `npm test`(`quiet-run --lock`)**232 passing／0 failing／0 pending**(改前 235 案,淨減 3 案:`unit-buildScripts` 31 → 28,見下「待發布之變更(2026-11-02 cv267)」);依 `script.txt` 實跑 cleanFolder 至 gDistRollupComps(不含 addVersion、modifyReadme、git、deploy),`dist/` 兩檔逐位元組同改前,`docs/` 除 jsdoc 產製時間與 `app.umd.js` 快取參數外同改前;第 6 列 `toolg/gDocExams.mjs`(主控未提交之批次改動)匯入之 `genDocsExams.mjs` 不在已安裝之 w-package-tools 1.1.21,該列以 HEAD 版副本實跑。報告 主控任務紀錄之 `cv267-修正報告.md`
- 前一輪驗證:2026-11-01 cv-rmdyn——全套 `npm test`(`quiet-run --lock`)**235 passing／0 failing／0 pending**(移除前 `mocha --dry-run` 亦 235 案,案數 0 增減);eslint 對改動檔(`src/App.vue`、`src/components/WComponentVue.vue`)0 error;`toolg/gDistRollupComps.mjs` 同設定另輸出至 `./tmp` 之 umd 不含 `refs/heads/master`、`raw.githubusercontent`、`base:` 載入碼(舊 dist 各 1 處),不含 `Dyn`。報告 主控任務紀錄之 `cv-rmdyn-修正報告.md`
- 前一輪驗證:2026-11-01 cv37——全套 `npm test`(`quiet-run --lock`)**235 passing／0 failing／0 pending**(220 + 新增 `unit-buildPopper` 15 案);新測試對修前(HEAD 之 src,`git archive` 副本)1 綠 14 紅,對 15 種變異皆有案例轉紅;eslint 對改動檔 0 error。報告 主控任務紀錄之 `cv37-修正報告.md`
- 再前一輪驗證:2026-10-31 cv29——全套 `npm test`(`quiet-run --lock`)**220 passing／0 failing／0 pending**(含新增 `unit-createTransitionState` 與 `e2e-transitionState` 共 45 案);新測試對修前(HEAD 之 src)全紅,對 17 種變異皆有案例轉紅;eslint 對改動檔 0 error。報告 主控任務紀錄之 `cv29-修正報告.md`
- 更早一輪驗證:2026-10-29 tm-compvue3——全套 175 passing／0 failing／0 pending;CPU 壓力負載(8 行程)改造前 5 次對改造後 5 次皆完成,本輪案 0 失敗,壓力行程全數結束;新增斷言對修前副本與變異皆轉紅。報告 主控任務紀錄之 `tm-compvue3-修正報告.md`
- 最早一輪驗證:2026-10-29 tm-compvue2——計時器相關測試之變異(新測試對照舊測試,新⊇舊)與 lag 400:1000、lag 1500:3000 各 5 次負載試驗,報告 主控任務紀錄之 `tm-compvue2-修正報告.md`

## 功能現況

| 功能 | 狀態 | 規則帳本 | 測試檔 | 已知缺口與待辦 |
|---|---|---|---|---|
| 建置腳本之失敗與離開碼(`script.txt` 各列) | 生效 | 一、R-B1、R-EXIT、R-B2、R-B3 | `unit-buildScripts`、`unit-workerFuncs` | 無(R-B2 依 w-package-tools 1.1.21 修訂,2026-10-29;2026-11-02 cv267 依 dspec〈自有套件之發布與建置腳本〉改回標準寫法,`toolg/` 不含自創包裝) |
| 範例檔名唯一與 kbname 一致 | 生效 | 一、R-B4、R-B5 | `unit-exampleNames` | 無 |
| 偵測類指令 `v-domresize`、`v-dommutation`、`v-domstable`、`v-domvisible` 之共同生命週期與指令值解析 | 生效 | (指令契約見各檔 JSDoc) | `unit-createDetectDirective`、`unit-createVnodeEmitter`、`unit-parseDetectValue`、`unit-domResize`、`e2e-domDirectives`、`e2e-hiddenMeasure` | 無 |
| `v-domresize` 之觀察回調 `onTrace`(轉交 wsemi `domDetect`;回調拋錯完全靜默:`createDetectDirective` 之 `quietKeys`) | 生效(新增,2026-10-29) | 二、R-T2 | `unit-domResize`「domResize onTrace」、`unit-createDetectDirective`(`quietKeys` 案) | 其餘三個偵測類指令未轉交 `onTrace`:可擴充,未做(見「已知缺口」第 1 項) |
| 計時器相關之測試以事件同步 | 部分 | 二、R-T1～R-T6 | `unit-domResize`(11 案)、`unit-buildScripts`(占用 5 案)、`unit-workerFuncs`(每案) | `e2e-*` 檔之等待站點(含 `e2e-hover` 2 案)屬批 E,未處理 |
| 有過場動畫之組件於 DOM 提供可偵測之 `state` 屬性:WDialog〔`hidden`/`opening`/`opened`/`resizing`〕、WTooltip 的 `.WPopperFix`〔`hidden`/`opening`/`opened`;WPopup、WTextSelect、WTextSuggest、WTimeday、WColorSelect、WSlider 提示等一併〕、WListExpandItem〔`collapsed`/`expanding`/`expanded`/`collapsing`〕、WGroupTags 與 WGroupDragdrop〔`idle`/`moving`〕;共用 `src/js/createTransitionState.mjs` | 生效(新增,2026-10-31 cv29;已發布) | 三、R-S1～R-S6 | `unit-createTransitionState`、`e2e-transitionState` | 見「已知缺口」第 4～6 項;WDialog 與浮層關閉無過場,不使用 `hiding`(待使用者裁示是否要加關閉過場) |
| `buildPopper` 之 `state` 歸屬:由 `buildPopper` 擁有(建構時即 `hidden`),提供取值 `ev.getState()` 與變更訊號(`ev.on('state')`、`vo.$emit('state')`);呼叫端宣告 `state` 時同步寫入並於建構時校正,未宣告不拋錯;`_keys` 不含 `state` | 生效(新增,2026-11-01 cv37,Gitea #37;已發布) | 三、R-S6 | `unit-buildPopper`(另 `e2e-transitionState` 浮層案為組件層回歸) | 建議 4(`buildPopper` 直接於 `.WPopperFix` 設屬性)不採,理由見 R-S6;下游 w-vditor-vue `WVditorVue.vue:338` 之註解「BuildPopper要求vo須預先宣告state」於本版發布後過時(該套件只讀,留待其主責更新;其宣告與綁定仍有效) |
| 測試用 Chromium 之啟動一律經 w-playwright(`launchBrowser` 為唯一出口,`autoInstall: true`,只啟動 headless shell) | 生效(新增,2026-11-13 pm-cv,排程第 442 項;已發布) | 四、R-PW-ONLY、R-PW-AUTO、R-PW-WIRING、R-PW-HEADLESS | `unit-launchWiring`(另 7 個瀏覽器測試檔經此出口) | Linux 缺系統相依不自動安裝(規則帳本 4.4) |
| `WExplorer` 轉換 `items` 失敗(wsemi 1.9.60 `filepathToTree` 對無效項目、路徑重複、資料夾與檔案同名、路徑段含分隔符號拋錯)時以 `error` 事件交給父元件;父元件未監聽 `error` 時改以 `console.error` 輸出一行 | 生效(新增,2026-11-14 wexp430,排程第 430 項第二批;已發布) | 五、R-EXP-EMIT、R-EXP-CONSOLE、R-EXP-ASYNC、R-EXP-VALID、R-EXP-KEEP | `e2e-explorerError`(13 案) | 失敗時維持上一次成功轉換之畫面(不清空);`error` 事件亦涵蓋 `showTreeFirstFolder` 之拋錯(規則帳本 5.4) |
| 日曆核心 `WTimedayCore`(WTimeday、WTimedayRange、WTimeminute、WTimeminuteRange 共用)之日期處理用 wsemi 日期函數 | 生效(rwcv 隨 2.5.88 發布;cv866 星期改 `getDayOfWeek` 已發布) | 六、R-TD-WSEMI、R-TD-CAL、R-TD-EMIT、R-TD-TODAY、R-TD-RANGE | `e2e-timeday`(21 案)、`unit-timedayWeekday`(11 案) | ‹› 翻頁之 12↔1 進退年仍自算(主控 2026-12-04 裁示維持:改 `addMonth` 即無法保留翻出再翻回之互動);跨午夜後「今日」快取(改前即如此) |
| 輸入框之值檢測(`WText`/`WTextCore` 之 `type`、`funVerify`;`WTextInt` 之含 0 正整數)改用 wsemi `chkValue`;詞彙、取值與訊息收於 `src/js/verifyInputValue.mjs` | 生效(2026-12-08 wc1208,排程第 920 項;已發布) | 七、R-IV-MAP、R-IV-VALID、R-IV-INVALID、R-IV-CUSTOM | `unit-verifyInputValue`、`e2e-textVerify` | 判定較舊版嚴(README〈Breaking changes〉);`WColorSelectInput` 之 `funVerify` 未接上(改前即如此,見 `sgud/feedback/feedback.md`) |
| prop 新舊值之比對 `isPropUnchanged(nv, ov)`(Vue 2 watch 判定是否真有變更:同一參照之物件為已變更、同一參照之原始值為未變更、不同參照之兩物件以 `isEqual` 比內容、其餘為已變更),為公開之深層模組 `src/js/isPropUnchanged.mjs` | 生效(新增,2026-12-13 cpv1141;已發布) | 八、R-PU-SAME-OBJ、R-PU-SAME-PRIM、R-PU-DEEP、R-PU-OTHER | `unit-isPropUnchanged`(37 案) | 本套件內尚無元件呼叫;含此模組之版本已發布;下游兩個圖表類套件之複本改接並刪除(第二階段)另案;頂層為陣列之 prop 不屬 `isobj` 之物件(規則帳本 8.4) |
| 重疊切換或更新以最後一次為準(async 狀態函式於第一個 await 之前取代號、每個 await 之後比對,被取代即放棄且不改任何狀態):`WDrawer.toggleValue`、`WListExpandItem.updateHeightContent`、`WListVertical.updateUseItems`、`WTree.setData`、`WJsonView.setData`、`WPanelScrollyCore.updateScrollTop`(另持待套用值,首次渲染之尺寸偵測於「待套用值存在且與目前不同」時不發出 `update:scrollTop`);無重疊時行為不變(`WPanelScrollyCore` 之差異限初始值非 0 之首次渲染事件,規則帳本 9.4) | 生效(新增,2026-12-14 cv333 含於 2.5.104,同日 `WPanelScrollyCore` 一輪含於 2.5.105) | 九、R-LW-TAG、R-LW-QUIET、R-LW-SINGLE、R-LW-UNLOCK、R-LW-PENDING、R-LW-TEST | `e2e-drawerOverlap`(8 案)、`e2e-expandItemOverlap`(4 案)、`e2e-listVerticalOverlap`(5 案)、`e2e-treeDataOverlap`(15 案)、`e2e-scrollyCoreOverlap`(24 案,含 7 個閘控案) | 疑似同類未重現:`WTree` `updateSelections`、`checkItems`,`WColorSelect.openEyeDropper`;`WDrawer` 之 `settleState`/`tagStateNow` 未動(已知缺口第 5 項);`WTree.setData`、`WJsonView.setData` 遇無效資料仍取代前一次之代號(規則帳本 9.4) |
| 表格類共用函數(下游兩個表格類自有套件各有之重複複本,收斂為單一擁有者):`cvCellText(v)`(儲存格值轉顯示字串)、`pickRowsByKeys(rows, keys)`(依 `keys` 取各列欄位,以自有鍵寫入,含鍵名 `'__proto__'`)、`autoComparator(a, b)`(欄位排序用之自動轉型比較函數)、`filterRowsByAll(rows, filterall)`(全表過濾);皆為公開之深層模組 `src/js/<函數名>.mjs`,不經主入口匯出 | 生效(新增,2026-12-17 排程第 1279 項;未發布) | 十、R-TF-CELLTEXT、R-TF-PICK、R-TF-PROTO、R-TF-CMP、R-TF-FILTER | `unit-cvCellText`(24 案)、`unit-pickRowsByKeys`(25 案)、`unit-autoComparator`(26 案)、`unit-filterRowsByAll`(22 案) | 本套件內尚無元件呼叫;下游兩個表格類套件之複本改接並刪除另案;已知限制見規則帳本 10.4(`autoComparator` 於數字字串與非數字字串混排時不滿足遞移性、`filterRowsByAll` 之串接式比對跨欄位且依鍵序、`pickRowsByKeys` 之 `get('__proto__')` 取得原型),其中前兩項與原則「結果與順序無關」之關係待主控裁示 |
| `WTooltip`／`WPopup` 觸發層(`div.WTooltipTrigger`):`triggerTabindex` 選項(預設 `0`,`null` 不帶屬性,整數照用);彈窗鍵盤開啟(焦點在觸發層本身時 `Enter`、空白鍵)、提示窗聚焦顯示(僅 `:focus-visible`)、`Esc` 關閉提示窗與最上層彈窗(焦點交回觸發層)、鍵盤焦點外框(`:focus-visible`,滑鼠點擊無外框);觸控以逐次 `pointerType` 判斷(觸控點選不顯示也不隱藏、觸控捲動不依游標座標重判並隱藏已顯示者)、滑鼠進出之去重、選用之觸控長按(`touchLongPress`,預設關);`editable` 為 false 時觸發層不帶 `tabindex`(不佔 Tab 停點,優先於 `triggerTabindex`)、轉 false 時收回顯示中之提示窗與彈窗(`ev.evEditableOff`,發出 `hide` 與 `input(false)`),轉回 true 恢復停點且不自動顯示;WShellEllipse 無提示文字之圖示改由其 wrapper 為單一停點 | 生效(新增,2026-12-17 cv347,Gitea #347;2026-12-18 cv347b 補 `editable`;未 commit、未發布) | 十一、R-TRG-TABINDEX、R-TRG-EDITABLE、R-TRG-KEY、R-TRG-FOCUS、R-TRG-ESC、R-TRG-OUTLINE、R-TRG-TOUCH、R-TRG-DEDUP、R-TRG-LONGPRESS、R-TRG-COMPAT | `unit-buildPopperTrigger`(87 案)、`e2e-tooltipTouch`(20 案)、`e2e-tooltipKeyboard`(30 案);`unit-buildPopper`(`ev` 方法清單含 `evEditableOff`)、`e2e-hover` 為回歸 | 已知限制見規則帳本 11.4(主控 2026-12-18 之裁定已記入):觸控長按手指滑出不取消計時(維持,已文件化)、內部元件一律不啟用長按(維持,是否提供穿透選項待使用端有需求再議)、去重只涵蓋指標事件先行之順序;`rulebook.md` 與 `state.md` 過長之拆分另案(非本輪);內部元件之 `triggerTabindex` 傳入與停駐點以規則帳本 11.1 表為準 |
| 鍵盤可及性:`WButtonChip` 之框層不帶正整數 `tabindex`、關閉鈕 `tabindex="0"`、可點層與關閉鈕支援 `Enter` 與空白鍵(不捲動、按住不重複)、僅鍵盤焦點顯示輪廓;`WPopup` 僅鍵盤開啟者於啟動鍵放開後移焦至內容(無可停駐處移至容器)、`Tab` 循環、關閉交回觸發層,滑鼠、觸控與程式開啟者不變(單一擁有者 `src/js/popupKeyboardFocus.mjs`);以 WPopup 組成之元件一併生效 | 生效(新增,2026-12-18 cv1353,Gitea #353;晚於 2.5.108) | 十二、R-KB-ORDER、R-KB-CHIPKEY、R-KB-CHIPOUTLINE、R-KB-POPUP-OPEN、R-KB-POPUP-TRAP、R-KB-POPUP-RETURN | `e2e-buttonChipKeyboard`(21 案)、`e2e-popupKeyboardFocus`(27 案)、`unit-popupKeyboardFocus`(38 案)、`e2e-tooltipKeyboard` | 12.4 盤點之不一致已於 cv1361 全部處理(見下一列);已知限制見 12.5 |
| 鍵盤可及性(cv1361):`WDialog` 對話框範式(開啟即移焦、`Tab` 循環、`Esc` 依可關閉條件且只處理最上層、交回開啟者);自製控制項(`WCheckbox`、`WImageCascading`、`WImageViewer`、`WButtonCircle`、`WShellEllipse`、`WTreeIconCheckbox`、`WTreeIconToggle`、`WTextSuggestCore` 項目)支援 `Enter` 與空白鍵、焦點視覺僅鍵盤焦點;`WButtonChip` 之關閉鈕於 `loading`／`prog` 中不觸發、slot 控制項不觸發 chip、`editable` 為 false 不佔停駐點 | 生效(新增,2026-12-18 cv1361;晚於 2.5.110) | 十二、R-KB-ACTIVATE、R-KB-FOCUSVIS、R-KB-DIALOG-*、R-KB-CHIPSLOT、R-KB-CHIPCLOSE | `e2e-dialogKeyboard`(79 案)、`e2e-keyboardActivation`(28 案)、`e2e-buttonChipKeyboard`(28 案)、`unit-evKeydownActivate`(7 案) | 已知限制見規則帳本 12.5(滑鼠開啟之對話框移焦於儲存鈕後按 `Enter` 即儲存;既有 `keyup.enter` 不判修飾鍵;開啟完成後才定版面者不再移焦) |
| *Dyn 組件(依 GitHub master 版號以 jsDelivr `/npm/` 動態載入自有套件之 14 個 `w-*-dyn` 組件)與其載入機制 `importResExt` | **已移除,不留相容**(2026-11-01 cv-rmdyn,Gitea #43;使用者 2026-11-01 裁示;已發布) | (無規則帳本條目) | (無專屬測試;全套 235 案不變) | 使用端改用對應套件之非 Dyn 組件(對照表見報告);已發布之舊版(≤2.5.37)umd 仍含 *Dyn,由使用端停用 |

## 晚於 2.5.110 之變更(2026-12-18 cv1361,排程第 1361、1362 項,未 commit、未發布)

- 新增 `src/js/evKeydownActivate.mjs`(自製控制項之啟動鍵共用判定);`popupKeyboardFocus.mjs` 增 `createDialogKeyboardFocus`(Tab 循環 `cycleTab` 與彈窗共用);`buildPopper.mjs` 之 `Esc` 註冊表加入 WDialog(`acquireEsc`、`releaseEsc`;彈窗與對話框依 z-index 只處理最上層)、觸發層按住啟動鍵不再重複開啟。
- 元件:`WDialog` 依對話框範式移焦、循環、`Esc`、交回(第一個可 Tab 元素不在可視範圍內者移焦內容捲動區,開啟過場落定時覆核一次);`WCheckbox` 增 `Enter`／空白鍵;`WImageCascading`、`WImageViewer`、`WButtonCircle`、`WShellEllipse`、`WTreeIconCheckbox`、`WTreeIconToggle`、`WTextSuggestCore` 之清單項目增空白鍵與鍵盤焦點輪廓(`WButtonCircle`、`WTextSuggestCore` 之焦點色改只在鍵盤焦點套用);`WShellEllipse`、`WButtonChip` 於 `editable` 為 false 時不佔停駐點;`WButtonChip` 之關閉鈕於 `loading`／`prog` 中不觸發、slot 內控制項之 `Enter`／`click` 不觸發 chip 之 `click`、`Enter` 判修飾鍵與組字中。
- 使用端可觀察之改變:`README.md` 〈Breaking changes〉四條(含:以 WDialog 作全頁遮罩者亦取走焦點)。
- 新增 `test/unit-evKeydownActivate.test.mjs`(7 案)、`test/e2e-keyboardActivation.test.mjs`(28 案)、`test/e2e-dialogKeyboard.test.mjs`(79 案)與測試頁 `test/tools/e2e-entry-keyboardActivation.mjs`、`test/tools/e2e-entry-dialogKeyboard.mjs`;`test/e2e-buttonChipKeyboard.test.mjs` 21 → 28 案,`test/tools/e2e-entry-keyboardFocus.mjs` 配合增加情境。
- 規則帳本十二(12.4 盤點項全部處理完畢、12.2 增 R-KB-ACTIVATE、R-KB-FOCUSVIS、R-KB-DIALOG-*、R-KB-CHIPSLOT、R-KB-CHIPCLOSE)。
- `package.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;本套件無標準圖。

## 晚於 2.5.108 之變更(2026-12-18 cv1353,Gitea #353)

- `src/components/WButtonChip.vue`:移除框層 `tabindex="1"`;可點層與關閉鈕加 `class`(`WButtonChipBtn`、`WButtonChipClose`)與空白鍵處理;關閉鈕 `tabindex` 2 → 0;移除兩者之內聯 `outline:none`,改由 scoped CSS 之 `:focus-visible` 輪廓。
- `src/components/WPopup.vue`:以捕獲監聽將觸發層之 `keydown`、`keyup`、`click`、`pointerdown` 與彈窗之 `show`、`hide` 送入新增之 `src/js/popupKeyboardFocus.mjs`;新增 `.WPopupContentFocus` 輪廓樣式;公開屬性與事件無改動。
- 使用端可觀察之改變:`README.md` 〈Breaking changes〉兩條;依賴 `[tabindex="1"]`／`[tabindex="2"]` 之選擇器需調整。
- 新增 `test/e2e-buttonChipKeyboard.test.mjs`、`test/e2e-popupKeyboardFocus.test.mjs`、`test/unit-popupKeyboardFocus.test.mjs` 與測試頁 `test/tools/e2e-entry-keyboardFocus.mjs`、`test/tools/unit-entry-popupKeyboardFocus.mjs`;`test/e2e-tooltipKeyboard.test.mjs` 之 WButtonChip 停駐點斷言由 2 改 1。
- `package.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;根目錄之建議書 `建議w-component-vue修正.md` 保留;本套件無標準圖。

## 待發布之變更(2026-12-18 第 2 輪 cv347b,Gitea #347 之續,未 commit、未發布)

- `src/js/buildPopper.mjs`:新增 `evEditableOff`(`ev.evEditableOff`,追加之方法,下游以自有 `vo` 呼叫者不受影響):`editable` 為 false 時清除觸控長按計時與文字選取暫停、鍵盤焦點狀態(`focusVisible`;`escDismissed` 於游標不在觸發層時),顯示中者改回 false、`displayPopper` 隱藏(發出 `hide`)並於 `$nextTick` 發出 `input(false)`;`editable` 仍為 true 時不處理。
- `src/components/WTooltip.vue`:`useTriggerTabindex` 於 `!vo.editable` 時回 `null`(優先於 `triggerTabindex`);新增 watch `editable`,轉 false 時呼叫 `bp.evEditableOff('editable')`;`editable`、`triggerTabindex` 之 JSDoc 與樣板註解補述。`WPopup.vue` JSDoc 同。`WShellEllipse.vue`:左右圖示之外層 wrapper 加條件式 `:tabindex="hasLeftIconTooltop?null:0"`(右同),無提示文字之圖示改由 wrapper 為單一停點(規則帳本 11.1 表)。
- 使用端可觀察之改變(`README.md` 〈Breaking changes〉原兩條各補一句):`editable` 為 false 之提示窗與彈窗,觸發層不再有 `tabindex`(不佔 Tab 停點),轉 false 時顯示中者被收回;內部元件中無提示文字者(WButtonCircle、WButtonChip、WProgressCircle、WShellEllipse 之圖示)與 `editable` 為 false 之 WTextSelect、WColorSelect 同。
- 測試:`unit-buildPopperTrigger` 75 → 87(+12,`evEditableOff…`)、`e2e-tooltipKeyboard` 17 → 30(+13)、`unit-buildPopper` 之 `ev` 方法清單斷言含 `evEditableOff`;測試頁 `test/tools/e2e-entry-tooltipTrigger.mjs`(可切換 `editable`、`v-model` 與無提示文字之內部元件);單元測試頁 `test/tools/e2e-entry-popperTrigger.mjs` 無改動。
- `package.json`、`package-lock.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;根目錄之建議書 `建議w-component-vue調整.md` 保留;標準圖 0 張改變(本套件無標準圖)。

## 待發布之變更(2026-12-17 排程第 1312 項 cv347,未 commit、未發布)

- `src/js/buildPopper.mjs`:模組層指標類型追蹤(引用計數,捕獲、passive 監聽 `pointerdown`、`pointermove`、`pointerover`、`wheel`)與 `Esc` 單一註冊表;`ev` 新增 `evEnter`、`evLeave`、`evPointerdown`、`evPointerup`、`evFocusin`、`evFocusout`、`evKeydown`;`windowScroll` 於最後一次指標為觸控時不重判;`displayPopper` 隱藏分支清除觸控計時與狀態;`destroy` 釋放追蹤與註冊並清計時。下游以自有 `vo` 呼叫者:新 `vo` 鍵(`touchLongPress`、`touchLongPressTime`、`touchHideTime`)以 `get` 取、可缺省,但 `Esc` 與指標追蹤對其同樣生效(規則帳本 R-TRG-COMPAT)。
- `src/components/WTooltip.vue`:觸發層加 `class="WTooltipTrigger"`、`:tabindex="useTriggerTabindex"` 與 `pointerenter`、`pointerleave`、`pointerdown`、`pointerup`、`pointercancel`、`focusin`、`focusout`、`keydown` 綁定;新 props `triggerTabindex`、`touchLongPress`、`touchLongPressTime`、`touchHideTime`;scoped CSS 外框規則。`WPopup.vue` 宣告並轉傳 `triggerTabindex`。內部元件:`WButtonCircle.vue`、`WButtonChip.vue` 傳 `:triggerTabindex="null"`,`WTextSuggestCore.vue` select 模式 `0`、suggest 模式 `null`,`WShellEllipse.vue` 移除兩個圖示外層 wrapper 之 `tabindex="0"`(規則帳本 11.1 表)。
- 使用端可觀察之改變(`README.md` 〈Breaking changes〉三條):觸控點選不再顯示提示窗;觸發層鍵盤可聚焦並顯示外框、提示窗可由 `Esc` 關閉;內部元件之 Tab 停駐點由重複改為單一。
- 新增 `test/unit-buildPopperTrigger.test.mjs`(75 案)、`test/e2e-tooltipTouch.test.mjs`(20 案)、`test/e2e-tooltipKeyboard.test.mjs`(17 案)與測試頁 `test/tools/e2e-entry-popperTrigger.mjs`、`test/tools/e2e-entry-tooltipTrigger.mjs`;`test/unit-buildPopper.test.mjs`、`test/tools/e2e-entry-hover.mjs`、`test/tools/e2e-setup.mjs` 配合改動(fnKeys 斷言、選擇器、`openPage` 之 `hasTouch` 選項)。
- `package.json`、`package-lock.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;根目錄之建議書 `建議w-component-vue調整.md` 保留,由主控於發布前處理;標準圖 0 張改變(本套件無標準圖)。

## 待發布之變更(2026-12-17 排程第 1279 項,未 commit、未發布)

- 新增 `src/js/cvCellText.mjs`、`pickRowsByKeys.mjs`、`autoComparator.mjs`、`filterRowsByAll.mjs`(各一檔,函數名＝檔名,`export default`,JSDoc 含 `@param`、`@returns`、`@example`;規則帳本十)與 `test/unit-cvCellText.test.mjs`(24 案)、`unit-pickRowsByKeys.test.mjs`(25 案)、`unit-autoComparator.test.mjs`(26 案)、`unit-filterRowsByAll.test.mjs`(22 案)。函數本體取自下游兩份舊複本之行為,依任務書行為表統一:`cvCellText` 對函數、`Symbol` 回 `''`(較早之複本回 `undefined`);`pickRowsByKeys` 保留自有 `'__proto__'` 鍵(舊複本遺失);`filterRowsByAll` 以 `Array.prototype.filter` 實作。
- 本套件內無任何元件、模組呼叫它們,現有行為不變;主入口 `WComponentVue.vue` 之匯出清單未動(既有 `src/js` 檔皆不經主入口匯出)。
- `sgud/` 之規則帳本(十與 3.4 對照表一列)、回饋與本檔更新;`README.md` 無 `src/js` 清單(API 區塊只由 `WComponentVue.vue` 產生),未改。
- `package.json`、`package-lock.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 與既有元件、既有 `src/js` 檔皆無改動。

## 已發布之變更(2026-12-14,cv333 含於 2.5.104,`WPanelScrollyCore` 一輪含於 2.5.105)

- 重疊切換以最後一次為準(規則帳本九):`src/components/WDrawer.vue`(`toggleValue`,代號欄位 `___tagToggleNow___`,與 `settleState` 用之 `tagStateNow` 分離)、`WListExpandItem.vue`(`updateHeightContent`)、`WListVertical.vue`(`updateUseItems`)、`WTree.vue`(`setData`)、`WJsonView.vue`(`setData`;`finally` 只讓最後一次解鎖 `lockFromSetData`)。無重疊時行為不變;`toggleValue` 之呼叫端(`changeValue`、`autoSwitchToHide`、`autoSwitchToShow`、`ckToggle`)無改動。
- 新增 `test/e2e-drawerOverlap.test.mjs`、`e2e-expandItemOverlap.test.mjs`、`e2e-listVerticalOverlap.test.mjs`、`e2e-treeDataOverlap.test.mjs` 與對應之測試頁 `test/tools/e2e-entry-*Overlap.mjs`(共 32 案)。
- `README.md` 補一句(`WDrawer` 重疊切換以最後一次為準);`sgud/` 之規則帳本(九)、經驗、回饋與本檔更新。
- `package.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;根目錄之建議書 `建議w-component-vue修正.md` 保留,由主控於發布前處理。
- (2026-12-14,`WPanelScrollyCore` 一輪)`src/components/WPanelScrollyCore.vue`:`updateScrollTop` 同款代號(`___tagScrollTopNow___`)加待套用值(`___scrollTopWait___`),`resizePanel`、`resizeShell` 經新方法 `emitScrollTopByResize` 於「待套用值存在且與目前 `divShell.scrollTop` 不同」時不發出 `update:scrollTop`(並記錄有遮蔽),待套用值經新方法 `clearScrollTopWait` 清除,有遮蔽且套用未改變捲動值而與給定值不同時補發 1 次目前值;新增 `test/e2e-scrollyCoreOverlap.test.mjs`(24 案)、`test/tools/e2e-entry-scrollyCoreOverlap.mjs`、`test/tools/e2e-stub-waitFun.mjs`(閘控用替身 `waitFun`)。事件差異:初始 `scrollTop` 非 0 時,首次渲染不再發出尚未套用之 `update:scrollTop(0)`;終態與修前相同,重疊之終態由舊值改為最後一值(規則帳本 9.4)。`README.md`(無 `WPanelScrolly` 行為文字,props 表不變)與其他元件、`package.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動。
- 未做(報告,未動):`WDrawer` 之 computed `changeValue` 含副作用,改為 watch 之提案見該輪報告(存於主控任務紀錄;規則帳本 9.4 仍記為不重構)。

## 已發布之變更(2026-12-13 cpv1141,已 commit,含於 2.5.103 或更早)

- 新增 `src/js/isPropUnchanged.mjs`(prop 新舊值比對之單一擁有者,函數本體與下游兩份複本相同,JSDoc 合併為通用說明;規則帳本八)與 `test/unit-isPropUnchanged.test.mjs`(37 案)。本套件內無任何元件、模組呼叫它,現有行為不變。
- `package.json`、`package-lock.json` 之 `wsemi` 升至 ^1.9.113 為本輪前即存在之未提交變更,非本輪所改。
- `toolg/`、`script.txt`、`dist/`、`docs/`、`README.md` 無改動(README 無深層模組清單;`dist`、`docs` 由發布流程產製)。
- 下游改接(第二階段)須待本套件含此模組之版本發布、且下游提高其 `w-component-vue` 相依範圍後進行。

## 已發布之變更(2026-12-08 wc1208,已 commit,含於 2.5.103 或更早)

- `package.json`:`wsemi` `^1.9.107` → `^1.9.108`(`package-lock.json` 同步 `wsemi` 1.9.108 及其相依 `diff2html` 3.5.0;`version` 未動)。wsemi 1.9.108 已移除 `verifyValue`,本套件本版之前之各版自原始碼(`src/`)被引用時打包失敗。
- 新增 `src/js/verifyInputValue.mjs`(`type` 詞彙、取值與錯誤訊息之單一擁有者,判定用 wsemi `chkValue`;規則帳本七)。`src/components/WTextCore.vue`、`WTextIntCore.vue` 改呼叫之;`WText.vue`、`WTextInt.vue` 只改 JSDoc;`WTextareaCore.vue` 只刪註解掉之舊檢測區塊。
- 行為:數字與整數類之判定變嚴(README〈Breaking changes〉);有效時發出之值與型別、無效時之取值與訊息、事件名稱與參數形狀不變。
- 新增 `test/unit-verifyInputValue.test.mjs`(42 案)、`test/e2e-textVerify.test.mjs`(15 案)與測試頁 `test/tools/e2e-entry-textVerify.mjs`。
- `toolg/`、`script.txt`、`dist/`、`docs/` 無改動(建置兩支腳本驗過後還原;`dist` 由發布流程產製)。

## 已發布之變更(2026-12-04 cv866,已 commit,含於 2.5.103 或更早)

- `package.json`:`wsemi` `^1.9.97` → `^1.9.99`(`package-lock.json` 同步;其 `version` 欄位由 npm 自 2.5.87 同步為 2.5.88,`package.json` 之 `version` 未動;`package.json` 結尾因 npm 多一個換行)。
- `src/components/WTimedayCore.vue`:每月第一天之星期改用 wsemi `getDayOfWeek`,刪除自寫之 `setUTCFullYear` + `getUTCDay` 取法與其註解(規則帳本六)。0000~9999 之畫面與 2.5.88 相同;超出範圍之月份不再輸出透明前方空格(彈窗矮 6px)。
- `README.md` 新增〈Breaking changes〉節。
- 測試:新增 `test/unit-timedayWeekday.test.mjs` 與 `test/tools/{calendarRef,timedayCells,runTimedayWeekday,stubGetDayOfWeek,unit-entry-timedayCore}.mjs`;`test/e2e-timeday.test.mjs` 增時區與月份、超出範圍斷言收緊;`test/tools/e2e-setup.mjs` 之 `bundleEntry` 新增 `opt.node`、`opt.alias`,並於打包前先建輸出夾(原有之平行清理競爭)。
- 已知(既有,未改):`e2e-timeday` 之 `readPanel` 以日格 inline `background-color` 非空判定「已選取」,透明色亦算(外審指出)。
- `toolg/`、`script.txt`、`dist/`、`docs/` 無改動(`dist` 由發布流程產製)。

## 已發布之變更(2026-12-04 rwcv,隨 2.5.88)

- `package.json`:`wsemi` `^1.9.95` → `^1.9.97`(`package-lock.json` 同步;其 `version` 欄位由 npm 自 2.5.86 同步為 2.5.87,`package.json` 之 `version` 未動;`package.json` 結尾因 npm 多一個換行)。
- `src/components/WTimedayCore.vue`:月天數改 `getMonthLastDay`、今日改 `nowDay2str`、星期改 UTC 取法、日字串年份固定 4 位(規則帳本六)。一般年月之顯示與互動不變;修正:年份 0000~0099 之星期與 0000-02 天數、年份 0000~0999 之發出值、曾跳過整日時區之月末月份只顯示 1 日;超出 0000~9999 之月份不再顯示日格。
- 新增 `test/e2e-timeday.test.mjs`(15 案)與 `test/tools/e2e-entry-timeday.mjs`;`test/tools/e2e-setup.mjs` 之 `openPage` 新增 `opt.timezoneId`。
- `toolg/`、`script.txt`、`dist/`、`docs/` 無改動(`dist` 由發布流程產製)。

## 已知缺口

1. 其餘三個偵測類指令(`v-dommutation`、`v-domstable`、`v-domvisible`)未轉交 `onTrace`:**可擴充,未做**(主控 2026-10-29 裁示;無測試需要,要做時各指令 `keys` 增 `onTrace`、`quietKeys` 傳 `['onTrace']`,並比照 `domResize onTrace` 補案)。
2. (已處置,2026-11-02 cv267)原 `toolg/cleanFolderStrict.mjs` 已移除,清空直接呼叫 w-package-tools 之 `cleanFolder`(依 dspec〈自有套件之發布與建置腳本〉規則 4)。
3. `e2e-*` 檔之等待站點(含 `e2e-hover` 2 案)屬批 E,未處理。
4. `state` 屬性未涵蓋:建議書範圍外且含 `transition: all 0.3s`、屬性改變時會改變版面之組件(`WPanelAvatar`、`WPanelBulge`、`WGroupBaggage` 等,未逐一盤點);WDialog 強制模式點擊外部之振動提示動畫(規則帳本 R-S5)。
5. `WDrawer` 自帶一份落定實作(`settleState`),未收斂至 `createTransitionState`;收斂須驗證其既有行為不變,不在 cv29 範圍。
6. WGroupTags/WGroupDragdrop 之 e2e 以頁面按鈕改 `value` 代替真拖放換序(兩者走同一條 `changeKeys` 路徑);逾時後備之 `marginMs=300`、`capMs=3000` 為經驗值。
7. (已處置,2026-12-14)原 `WPanelScrollyCore.updateScrollTop` 同類未修(cv333 同款修正使「初始 `scrollTop` 且不再改」轉紅而還原):已以代號加待套用值遮蔽處理(規則帳本 9.4);遺留:初始值非 0 時首次渲染之 `update:scrollTop` 事件序列變少(視為缺陷之修正,不再發出尚未套用之 0),下游若依賴該自發之 0 須另議,本套件內與可見之下游原始碼無依賴。
8. (2026-12-14 cv333)`WTree.setData`、`WJsonView.setData` 遇資料非陣列或物件時,仍於進入時取代前一次之代號(較早者放棄、本次回錯誤訊息);要不取代須先判型別再取代號,未做(規則帳本 9.4)。

## 已發布之變更(2026-11-14 wexp430,已 commit,含於 2.5.103 或更早)

- `package.json`:`wsemi` `^1.9.59` → `^1.9.60`(`package-lock.json` 同步;`package.json` 結尾因 npm 多一個換行,`version` 未動)。
- `src/components/WExplorer.vue`:`convertItems` 之 `.catch` 由 `console.log(err)` 改為 `vo.$emit('error', err)`,且 `vo.$listeners.error` 不存在時另以 `console.error` 輸出一行 `WExplorer: <message>`;JSDoc 補 `@vue-event {Error} error`。資料有效時畫面與行為不變。
- 新增 `test/e2e-explorerError.test.mjs`(13 案)與測試頁 `test/tools/e2e-entry-explorerError.mjs`。
- `toolg/`、`script.txt`、`dist/`、`docs/`、`src/AppZoneWExplorer.vue` 無改動;既有標準圖:本套件無標準圖,0 張改變。
- 使用端(以 `@error` 接收者):`error` 事件為新增,未接收者行為由「靜默」變為 `console.error` 一行。

## 已發布之變更(2026-11-13 pm-cv,已 commit,含於 2.5.103 或更早)

- 測試用瀏覽器改經 w-playwright(規則帳本四:R-PW-ONLY、R-PW-AUTO、R-PW-WIRING、R-PW-HEADLESS):`test/tools/e2e-setup.mjs` 之 `launchBrowser` 由 `w-package-tools-e2e/src/launchChromium.mjs` 改為 `wpw.launchChromium({ headless: true, autoInstall: true })`(7 個測試檔皆經此出口);`package.json` 新增 devDependency `w-playwright` ^1.0.1(`package-lock.json` 同步;其 `version` 欄位由 npm 自 2.5.50 同步為 2.5.51,`package.json` 之 `version` 未動)。
- 新增 `test/unit-launchWiring.test.mjs`(3 案)與子行程 `test/tools/runLaunchBrowserMissing.mjs`。
- `README.md` 新增「Testing」一節(測試經 w-playwright 啟動、安裝與離線作法、守門參數與原因、不支援之環境變數)。
- `src/`、`toolg/`、`script.txt`、`dist/`、`docs/` 無改動;對外 API 無變更(dist 不含 playwright)。既有標準圖:本套件無標準圖,0 張改變。
- `w-package-tools-e2e`(devDependency)已無使用處,主控 2026-11-13 裁示移除(`npm uninstall`)。

## 已發布之變更(2026-11-02 cv267,已 commit,含於 2.5.103 或更早)

- 依 dspec〈自有套件之發布與建置腳本〉(使用者 2026-11-02 裁示)將 `toolg/` 改回標準寫法:移除 `toolg/cleanFolderStrict.mjs`(2026-10-14 修正輪自創之包裝);`toolg/cleanFolder.mjs` 改為 `cleanFolder('dist')`、`cleanFolder('docs')`(自 `w-package-tools/src/cleanFolder.mjs` 匯入);`toolg/gExtractHtml.mjs` 改自 `w-package-tools/src/cleanFolder.mjs` 匯入 `cleanFolder`(清 test-html、test-action)。`src/`、`package.json`、`script.txt`、`CLAUDE.md` 無改動。
- `test/unit-buildScripts.test.mjs`:原直驅 `cleanFolderStrict` 之 6 案撤除,改為以副本並指定 cwd 執行 `toolg/cleanFolder.mjs`(第 4 列 6 案:可清空、不存在建立、dist 為檔案、docs 為檔案、dist 持續占用〔重試且失敗不只一次、耗時 ≥ 2700 ms〕、暫時占用於重試期間解除);原「目標不存在且上層為檔案」案不保留(toolg 目標皆 cwd 相對路徑,造不出;由上游自身測試負責)。`unit-buildScripts` 31 → 28 案,全套 235 → 232 案。
- `sgud/`:撤除據自創包裝所立之 R-B2「本層」規則,改為依 dspec;經驗(`experience.md`)相關兩則保留原文並加註。
- 既有標準圖:本套件無標準圖(`test/pics` 不存在),0 張改變。
- 已知前提:工作樹之 `toolg/gDocExams.mjs`(主控未提交之批次改動,呼叫 `genDocsExams`)須 w-package-tools 升至含 `src/genDocsExams.mjs` 之版本才可執行(已安裝 1.1.21 無此檔)。

## 已發布之變更(2026-11-01 cv-rmdyn,已 commit,含於 2.5.103 或更早)

- 移除 14 個 `src/components/*Dyn.vue`(`WAggridVueDyn`、`WCkeditorVueDyn`、`WEchartsVueDyn`、`WHighchartsVueDyn`、`WHighstockVueDyn`、`WImageCascadingDyn`、`WImageViewerDyn`、`WLeafletVueDyn`、`WMaplibreglVueDyn`、`WQuillVueDyn`、`WTableDyn`、`WThreejsVueDyn`、`WTinymceVueDyn`、`WVditorDyn`)、`src/js/importResExt.mjs`、孤兒 `src/js/getVue.mjs`(僅被 Dyn 組件引用)、12 個示範頁 `src/AppZone*Dyn.vue`。
- `src/App.vue`:移除上列示範頁之 import、template 掛載、components 註冊與整組 `dynamic` 選單群(選單項 84 → 72);`?cmp=` 註解範例改 `w-tree`。
- `src/components/WComponentVue.vue`:以 `node toolg/gMergeComps.mjs` 重生(僅減 14 行 import、14 行 `Vue.component('w-*-dyn')`)。
- `package.json`、`README.md`、`test/`、`toolg/` 無改動(盤點 0 命中);`docs/`(jsdoc 與範例頁)、`dist/` 為發布流程(`script.txt`:cleanFolder → jsdoc → gDocExams → rollup)重生之產出,本輪不動,發布時重生後即不含 *Dyn。
- 既有標準圖:本套件無標準圖(`test/pics` 不存在),0 張改變。
- 建議書(Gitea #43)由主控處理。

## 已發布之變更(2026-11-01 cv37,已 commit,含於 2.5.103 或更早)

- `src/js/buildPopper.mjs`:新增 JSDoc;`state` 改由 `buildPopper` 擁有(內部變數,建構時 `hidden`),`_keys` 移除 `'state'`;新增 `ev.getState()`、變更訊號(`ev.emit('state', s)` 與 `vo.$emit('state', s)`,值有變更時發,建構初值不發,`ev.emit` 外包 try/catch);`vo` 已宣告 `state`(`haskey`)時建構時與每次變更同步寫入 `vo.state`,未宣告略過、不拋錯。`.WPopperFix[state]` 之語彙與時機不變。
- `src/components/WTooltip.vue`:僅 `data` 內 `state` 之註解(行為不變;仍宣告 `state` 供 `:state` 綁定)。
- `test/`:新增 `unit-buildPopper.test.mjs`、`tools/e2e-entry-buildPopper.mjs`;既有標準圖:本套件無標準圖,0 張改變。
- 建議書 `建議w-component-vue調整.md`(Gitea #37)由主控於發布前刪除。

## 已發布之變更(2026-10-31 cv29,已 commit,含於 2.5.103 或更早)

- 新增 `src/js/createTransitionState.mjs`(過場狀態追蹤器);`WDialog.vue`、`WTooltip.vue`(及 `WPopup.vue` 之 JSDoc)、`src/js/buildPopper.mjs`、`WListExpandItem.vue`、`WGroupTags.vue`、`WGroupDragdrop.vue` 新增 `state` 屬性(只新增屬性,外觀、動畫時間、互動不變;值與轉換時點見規則帳本三)。(cv29 時 `buildPopper` 之 `vo` 須宣告 `state`,已於 cv37 改由 `buildPopper` 擁有,見上節。)
- `README.md` 新增「State attribute of components with transitions」一節。
- `test/`:新增 `unit-createTransitionState.test.mjs`、`e2e-transitionState.test.mjs`、`tools/e2e-entry-transitionState.mjs`、`tools/e2e-entry-createTransitionState.mjs`;`tools/e2e-setup.mjs` 之 `bundleEntry` 新增 `opt.srcDir`(別名 `@src`),`openPage` 新增 `opt.clock`;既有標準圖:本套件無標準圖(`test/pics` 不存在),0 張改變。
- 建議書 `建議w-component-vue調整.md`(Gitea #29)由主控於發布前刪除。

## 已發布之變更(2026-10-29,已 commit,含於 2.5.103 或更早)

- `src/js/domResize.mjs`:`keys` 增 `onTrace`,`quietKeys: ['onTrace']`,JSDoc 補述(未給時行為同前,無破壞性變更;`onTrace` 拋錯完全靜默)。
- `src/js/createDetectDirective.mjs`:新增選用參數 `quietKeys`(預設空,其他三個偵測類指令行為不變):列於其中之函數設定鍵,拋錯時不 `console.error` 提示,仍交回偵測器。
- `package.json`:`wsemi` ^1.9.25 → ^1.9.30、`w-package-tools-e2e` ^1.0.10 → ^1.0.11(`version` 未動)。
- `test/`:`unit-domResize`、`unit-buildScripts`、`unit-workerFuncs` 改為事件同步;新增 `test/tools/traceKit.mjs`、`loadTrial.mjs`、`loadPreload.mjs`。
- `test/`(tm-compvue3):`unit-buildScripts` 之清空兩案依 w-package-tools 1.1.21 之新行為改斷言並更名(首次即拋錯、非占用類不重試;2026-11-02 cv267 已改為經 `toolg/cleanFolder.mjs` 執行,見該節);`unit-domResize` 之五種回調形態案改斷言拋錯案無任何 console 輸出;`unit-createDetectDirective` 新增 `quietKeys` 案。
