# 回饋

任務中發現之自有套件、全域技能、全域設定之調整與抽提提案;只增不改,處置結果另記一列。

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-11-13 | 自有套件 | w-playwright | `setBrowserTypeForTest` 之替身層不自動安裝(缺檔一律 `E_BROWSER_MISSING`),使用端無法以替身驗證自己傳了 `autoInstall: true`。本輪以子行程(空的 `PLAYWRIGHT_BROWSERS_PATH` 加無人監聽之 `PLAYWRIGHT_DOWNLOAD_HOST`)區分 `E_INSTALL`／`E_BROWSER_MISSING` 驗證。建議 README〈Testing〉列此作法;或於 `onTrace` 之 `launch-options` 事件增 `autoInstall` 欄位(使用端無需子行程即可斷言)。 | `test/unit-launchWiring.test.mjs` C 案;`test/tools/runLaunchBrowserMissing.mjs` |
| 2026-12-04 | 自有套件 | wsemi | 日期函數家族缺「星期幾」(如收 `'YYYY-MM-DD'` 回 0=日～6;無效回 `''`,不經本機時間,年份 0000～9999)。屬常見處理函數且為 `addDay`、`getMonthLastDay` 之同族;下游自取需自行以 `setUTCFullYear` 避開年份 0～99 對映,dayjs 解析亦有該問題。 | `src/components/WTimedayCore.vue` `calendarCells`;wsemi 1.9.97 `src/` 無對應函數 |
| 2026-12-04 | 全域技能 | update-pks | 步驟 6a 以 node 子行程 `import()` 驗使用端引用時,供打包器用之瀏覽器模組(匯入 `.css` 者)必然失敗(`ERR_UNKNOWN_FILE_EXTENSION`),與升版無關。建議列為排除類(只確認檔案存在,或改以專案之打包器驗)。 | 本輪 66 個進入點中唯一失敗者 `wsemi/src/domShowImages.mjs`(其相依匯入 `viewerjs` 之 css);該檔於升版前後相同 |
| 2026-12-04 | 自有套件 | wsemi | (前列「缺星期幾」之處置)wsemi 1.9.98 起提供 `getDayOfWeek`,本套件 cv866 改用。 | `src/components/WTimedayCore.vue` `calendarCells`;wsemi `src/getDayOfWeek.mjs` |
| 2026-12-04 | 全域技能 | role-coder-for-test | 平行(`mocha --parallel`)之測試檔各自清自己之暫存子夾後順手 `rmdir` 共用父目錄(`test/_tmp`)時,與他檔打包之建目錄互競:webpack 之 `mkdirp` 建父、建子之間父目錄被移除即 `ENOENT`。建議 §4 目錄配置載明:使用共用父目錄者於寫入前先建好自己之子夾(父目錄非空即移不掉),或父目錄不由個別測試檔移除。 | `test/tools/e2e-setup.mjs` `bundleEntry`／`removeBundle`;探針(子行程持續 `rmdirSync` 父目錄)修前 30/30 `ENOENT`、修後 0/30 |
| 2026-12-04 | 全域技能 | update-pks | 步驟 6a 另有兩類必然之假失敗:①由打包器補副檔名之深層引用(`lodash-es/isArray`、`@popperjs/core/lib/modifiers/computeStyles`),node 之 ESM 解析必拋 `ERR_MODULE_NOT_FOUND`;②掃描把測試碼內之正規式與樣板字串當成引用。建議:前端專案改以打包器解析(或 `require.resolve` 補驗①),掃描只認陳述式起首之 `import`／`export … from`。 | 本輪 139 個引用中 8 個失敗,全屬此兩類與上列 css 類,升版只動 `wsemi` 一個套件 |
