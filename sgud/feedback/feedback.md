# 回饋

任務中發現之自有套件、全域技能、全域設定之調整與抽提提案;只增不改,處置結果另記一列。

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-11-13 | 自有套件 | w-playwright | `setBrowserTypeForTest` 之替身層不自動安裝(缺檔一律 `E_BROWSER_MISSING`),使用端無法以替身驗證自己傳了 `autoInstall: true`。本輪以子行程(空的 `PLAYWRIGHT_BROWSERS_PATH` 加無人監聽之 `PLAYWRIGHT_DOWNLOAD_HOST`)區分 `E_INSTALL`／`E_BROWSER_MISSING` 驗證。建議 README〈Testing〉列此作法;或於 `onTrace` 之 `launch-options` 事件增 `autoInstall` 欄位(使用端無需子行程即可斷言)。 | `test/unit-launchWiring.test.mjs` C 案;`test/tools/runLaunchBrowserMissing.mjs` |
| 2026-12-04 | 自有套件 | wsemi | 日期函數家族缺「星期幾」(如收 `'YYYY-MM-DD'` 回 0=日～6;無效回 `''`,不經本機時間,年份 0000～9999)。屬常見處理函數且為 `addDay`、`getMonthLastDay` 之同族;下游自取需自行以 `setUTCFullYear` 避開年份 0～99 對映,dayjs 解析亦有該問題。 | `src/components/WTimedayCore.vue` `calendarCells`;wsemi 1.9.97 `src/` 無對應函數 |
| 2026-12-04 | 全域技能 | update-pks | 步驟 6a 以 node 子行程 `import()` 驗使用端引用時,供打包器用之瀏覽器模組(匯入 `.css` 者)必然失敗(`ERR_UNKNOWN_FILE_EXTENSION`),與升版無關。建議列為排除類(只確認檔案存在,或改以專案之打包器驗)。 | 本輪 66 個進入點中唯一失敗者 `wsemi/src/domShowImages.mjs`(其相依匯入 `viewerjs` 之 css);該檔於升版前後相同 |
