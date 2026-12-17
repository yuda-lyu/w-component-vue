# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.

## 2026-10-14 建置腳本離開碼審計(run01)

- **w-pksupdate 怎麼判定 script.txt 各列**(讀其 `src/ectScripts.mjs`、`src/runScript.mjs`):以 PowerShell 逐列執行;node 列失敗＝離開碼非 0 或輸出含 `[RollupError]`;`./node_modules/.bin/`(jsdoc)與 git 列不判定;首個 git 列前之 dist 閘門只攔「dist 有刪除且無任何產出」;`#node toolg/addVersion.mjs` 與 `#npm publish` 會被改寫為執行,`#npm test` 不會。
- **`[RollupError]` 字樣只出現在 Rollup 自身錯誤**(如相對引用解析不到,Node 印成 `Error [RollupError]: …`);Babel 外掛之語法錯印成 `SyntaxError`、字串 reject、fs 錯誤都沒有此字樣——不可把字樣當成離開碼的替代。
- **Rollup 對無法解析之「裸」引用只警告並當 external**,建置照常成功;要注入「缺模組」造出建置錯誤,須用相對路徑。驗證「失敗會被攔」時兩種都要測,否則會漏掉「成功但產物壞」這一類。
- **沙箱實跑建置腳本**:把 `git show HEAD:toolg/<x>.mjs` 之副本放在 repo 內 `tmp/` 下之沙箱,以 `spawnSync(process.execPath, [...], { cwd: 沙箱 })` 執行,裸 import 會向上解析到 repo 之 node_modules;沙箱需有 `package.json`(rollupFile 讀 banner)、`docs/`(gDocExams 以非遞迴 mkdir 建 `docs/examples`)、全部 `toolg/`(`src/components/demolink.vue:45` 引用 `../../toolg/cvCasename.mjs`)。缺任一項的失敗是沙箱造成的,不是產品事實(本次兩度踩到,皆先查成因才下結論)。
- **Windows 造清空失敗**:以子行程之工作目錄占住目標下之子資料夾,`fs.rmSync` 即 EPERM(穩定重現);Linux 不成立,跨平台測試改用「目標為檔案」。
- **產物差異歸因法**:`npm pack <套件>@<舊版> --pack-destination tmp/...`(先驗 sha512 與 HEAD 之 package-lock 相同),以 `/c/...` 形式路徑給 GNU tar 解壓(`C:` 會被當成遠端主機),再以其 `src/` 直接 import 重建;與 HEAD 逐位元組比對即可分離「套件版本」與「相依版本」之影響。本次:1.1.16 重建＝HEAD,故 worker 差異全來自 w-package-tools 1.1.18。
- **worker 產物之瀏覽器驗證不需伺服器**:`page.setContent` 之 about:blank(origin null)下 blob worker 可用;產物為 `export{X as default}` 之 ES module,可改寫成掛 window 後以 `addScriptTag({ type: 'module', content })` 載入。`page.workers()` 可數殘留 worker;對呼叫後之 blob URL 做 fetch 可判斷是否已 revoke。
- **換行正規化陷阱**:`git show HEAD:<檔>` 給的是正規化後之 blob(LF),工作區檔可能是 CRLF 或混合;比對產生器之輸出應與工作區檔比,不要與 blob 比(`src/components/WComponentVue.vue` 為 CRLF/LF 混合)。
- **自己犯過的路徑錯**:把 git-bash 之 `/c/...` 路徑交給 `node -e` 讀檔,被解成 `C:\c\...`;改寫成 cwd 相對路徑之 `.mjs` 腳本即可(全域規範 §11.3)。
- **fsCleanFolder 之回傳形狀不一**(wsemi 1.9.15 與 w-package-tools 內附 wsemip 1.8.42 皆然):判定成功以「有 `success`」為準,不要只看 `.error`。注意本 repo 建置腳本實際執行的是 w-package-tools 內附之 `src/wsemip.umd.js`,不是 `node_modules/wsemi`;引用執行碼時要指向實際被 import 的那份。
- **外部複審找到我漏的格(2026-10-14)**:自審 54 格之表,Opus 子代理只讀複審後新增 10 格、修正 6 項,其中最重要的「範例檔名撞名」(84 個 AppZone、1510 個範例只產生 1501 個檔名,9 組被靜默覆寫,`docs/examples/w-popup_isolated.html` 實為 tooltip 範例)早已存在於受追蹤產物中。教訓:「成功但產物壞」這一類不能只靠注入失敗去找,要拿**原始碼的成員數對產物的成員數**(N 個範例 → N 個檔)去對帳。
- **純移除 catch 依賴 Node 預設**:`NODE_OPTIONS=--unhandled-rejections=warn` 時未處理 rejection 之離開碼為 0(實測);建置腳本要可靠地非 0,頂層 catch 後明設 `process.exitCode = 1`。
- **我的 harness 有兩處與真實入口不同**:jsdoc 以 `node node_modules/jsdoc/jsdoc.js` 直跑而非 `.bin` shim;node 列以 `spawnSync(process.execPath)` 直跑而非 w-pksupdate 之 PowerShell 組法。複審以實際組法補測確認離開碼語意相同(stderr 有輸出而 exit 0 不判失敗)。寫 harness 時先列出與真實入口之差異。
- **改範例名稱須使用者同意**(全域規範 §10.1);範例檔名公式手寫兩處(`toolg/gExtractHtml.mjs:245-246`、`src/components/demolink.vue:75-78`),改一處會使 app.html 之連結靜默 404。

## 2026-10-14 建置腳本離開碼修正(run02)

- **先寫測試、先跑紅**:工作區之 toolg 尚未修改時即等於修前,直接跑新測試就是修前紅,不必另取副本;本輪 unit-buildScripts 修前 20 紅 8 綠、修後 28 綠。修前就綠的案例(成功路徑對照、兄弟守門)以變異證分辨力:測試留一個只供驗證用之來源切換環境變數(`W_TOOLG_DIR`、`W_WORKER_DIR`),把腳本或產物換成吞錯、不清空、不檢查、壞產物、語意被改、不終止 worker 之變體,逐一確認預期之案例轉紅。
- **「目標為檔案」不一定能分辨修正**:第 11 列(gExtractHtml)清空 test-html 失敗時,修前也會因為後續寫檔失敗而非 0;能分辨的是「子資料夾刪不掉、但後續寫檔照樣成功」之情形(修前以 0 續行並留下舊頁)。挑注入方式時,先問「修前在這個注入下真的會走到被測的缺陷嗎?」。
- **跨平台之「刪不掉」**:Windows 以子行程之工作目錄占住子資料夾;POSIX 以唯讀子資料夾(內放檔案、chmod 0o555),以 root 執行時無法模擬須略過。要在重試期間解除鎖,解除動作必須在另一個行程:測試以 `spawnSync` 跑腳本時本行程之計時器不會觸發。
- **ESM 頂層同步拋錯恆為 1**:`--unhandled-rejections` 之 default、warn、none 下皆以 1 結束(實測),故同步流程以拋錯結束即滿足「離開碼不依賴該模式」;非同步流程才需頂層 catch 明設 `process.exitCode = 1`。
- **Write 工具會把字串中之 ` ` 寫成實際之行分隔字元**(Edit 工具之 old_string 亦同樣轉換),eslint 因而報 no-multi-str 等錯;以 node 把該字元換回跳脫文字,改動時避開含該跳脫之片段。
- **worker 產物之「呼叫後終止」可由產物外層之 `.finally(()=>{X.terminate()})` 移除來造變體**:以此證明「呼叫後無殘留 worker」之斷言有分辨力(21 案全紅)。

## 2026-10-16 範例檔名撞名修正(run03,D1)

- **改名時改「後寫入者」**:撞名時占住舊檔名的是後寫入者(檔案依 getFiles 順序、同檔依範例順序),而舊檔名通常描述的是先寫入者;改後寫入者使 9 個舊檔名都還在且改放名稱所指之範例,另新增 9 個檔名,沒有任何網址消失。
- **重複之 casename 先看同區兄弟之命名慣例**:text-suggest、timeminute-range 之 5 個重複皆位於檔案後半之 border 變體區,同區其他範例都以 `border & ` 起首,只有它們漏了;補前綴即是「看名稱即知」之名。截斷撞名者以重排屬性使區分者進入前 4 段,屬性一字不減。
- **新舊產物逐檔比對法**:把 HEAD 之 toolg(`git show`)與 HEAD 之 AppZone 放進 `tmp/` 沙箱跑第 11 列,另以工作區跑一次,逐檔比;先以舊版產物對帳受追蹤之 `docs/examples`(把 CDN 行換回 `../dist/...`)1501 頁全同,證明沙箱可重現實際產製,再看新版之差異(1492 同、9 舊檔名改內容、9 新檔名只差標籤 1 行)。
- **app 之連結以真瀏覽器驗**:沙箱跑第 9 列(gDistApp,約 40 秒)產 app.html,`file://…/app.html?cmp=<kbname>` 開啟,`addInitScript` 把 `window.open` 換成記錄器,點 demolink 之第 3、5 個子元素(example、code 按鈕),比對網址與產物檔是否存在。
- **async 函式在同步腳本內之失敗**:w-package-tools 之 `extractHtml` 是 `async` 但內部無 await,寫檔同步發生、失敗卻成為 rejected promise;未接 promise 時預設模式為 1、warn 模式為 0(實測)。看到「同步腳本呼叫 async 函式而不接回傳值」就要查離開碼。
- **建置在 Windows 跑,檔名唯一性要不分大小寫比**:只差大小寫之兩檔名在 Windows 會互相覆寫。
- **git 之換行警告不一定是自己造成**:autocrlf=true 時 HEAD blob 為 LF、工作區為 CRLF;`src/AppZoneWTextSuggest.vue` 之工作區原本就是 LF,改動後 git 才提示,依行號置換並保留原換行即可,不要整檔轉換。

## 2026-10-29 計時器相關測試事件化(tm-compvue2)

- **動工前快照要完整才有意義**:負載試驗之「改造前基準」用 `git archive HEAD src test toolg package.json script.txt` 解到 `tmp/<名>/base`,`node_modules` 以 junction(`cmd //c mklink /J`)連回;只複製 `src/js` 與 `test` 之半成品快照缺 `src/AppZone*.vue`、webpack 找不到 `lodash-es`,出現之失敗是快照造成,不是產品事實(先小跑一次冒煙再開基準)。結案刪除前以不跟進連結之方式列出 junction、`cmd //c rmdir` 拆除並回驗 `node_modules` 完好,才遞迴刪除。
- **junction 共用 `node_modules` 時,升相依須等基準跑完**(基準與工作樹共用同一份 `node_modules`);基準期間可編輯工作樹之 `src`/`test`(快照有自己的副本)。
- **舊測試在三種負載下可能一次都不紅**:本套件 15 次(8 壓力行程、lag 400:1000、lag 1500:3000 各 5 次)只有 2 個與計時無關之預存紅案(見下),`sleep(10)` 與延後發出之 1 ms 計時器同輪建立、依到期時間排序,負載不顛倒;改以規格 P7 之「非缺陷之時序變異」(`domDetect` 之延後發出計時器由 1 ms 改 40 ms,行為語意不變:舊測試轉紅、新測試不受影響)與單案耗時佐證。
- **預存紅要先在 HEAD 單獨確認再歸因**:`unit-buildScripts` 之 `cleanFolderStrict` 2 案(`retried only 1ms`)在 HEAD、無負載時即紅:w-package-tools 1.1.21 之 `cleanFolder` 改為「非 success 即拋、僅占用類自行重試」,`toolg/cleanFolderStrict.mjs` 之迴圈在第一次呼叫即被例外帶出,不再重試非占用類錯誤。升相依(update pks)後未重跑 `unit-buildScripts` 應是它沒被發現的原因(推測)。(2026-11-02 依 dspec〈自有套件之發布與建置腳本〉撤,改回標準寫法:`toolg/cleanFolderStrict.mjs` 已移除,清空直接呼叫 w-package-tools 之 `cleanFolder`)
- **Windows 之占用就緒不必等**:子行程以 `cwd: sub` 建立,工作目錄應於行程建立時即已占用(早於 JS 執行;此為推論,未另行實測),`sleep(500)` 只是保險,舊測試於 15 次負載下無一失敗與此相符;改為子行程輸出標記、父行程見標記才續行,語意明確且不受負載影響。
- **暫時性占用案要以「第一次確因占用而失敗」為閘門**:`fs.rmSync` 於 Windows 對他行程之工作目錄拋 EBUSY／EPERM;清空腳本載入 `watch-fs.mjs` 包覆 `fs.rmSync` 等(wsemip 之 `fsCleanFolder` 以 `fs.rmSync` 屬性呼叫,故可包覆),首次占用失敗時同步寫 `FS-BUSY`,父行程見標記才釋放並斷言 `o.busy`,不再以子行程計時器(1200 ms)與清空腳本啟動時間賽跑。清空腳本須為非同步子行程(`spawn`),父行程之事件迴圈才能於重試期間釋放占用。
- **「呼叫後不殘留 worker」之同步點**:在呼叫前註冊 `page.on('worker')`,收集每個 worker 之 `close` 事件,呼叫後等全部 `close`,再斷言 `page.workers()` 為 0;21 案於全套與三種負載下皆綠、缺陷版(不 `terminate`)變異兩案皆紅。缺陷版每案等滿 30 秒上限,變異只取 2 案。
- **否定斷言之屏障**:microtask 排定者(如 `refreshKey` 之重新比較)以 `setImmediate` 作屏障即可斷言「尚未發生」之相反面——屏障前必已執行,與負載無關;不必用 `sleep(10)` 觀察窗。
- **`check` 事件為同步通知**:`fireRO` 內量測與是否判定為變化同步完成,「未發出」不必等待,直接斷言 `changed:false` 與 `emit` 數不增;`emit` 於派發給指令之前通知,`until` 之續行在回調返回後之 microtask,續行時指令已轉發完畢。
- **對照 w-converhp 等先例**:明細表之站點清單可能漏列同型站點(本輪 `unit-domResize` 漏 1、`unit-buildScripts` 漏 3),開工時以 `rg -n "sleep\(|waitForTimeout|setTimeout"` 對檔重盤。

## 2026-10-29 修正輪(tm-compvue3)

- **上游行為變更先查證是設計還是缺陷,再改斷言**:w-package-tools 1.1.21 之 `cleanFolder` 對非占用類錯誤首次即拋,查其 JSDoc(`src/cleanFolder.mjs:7-13`)、實作註解(`src/buildCheck.mjs:536-541`)與其自帶測試(`test/unit-cleanFolder.test.mjs:62-74`、`unit-wsemipContract.test.mjs:144-158`)三處一致,確定為設計;斷言改為「首次即拋、訊息以 `can not clean folder[` 起頭並含目標絕對路徑、目標檔案不被改動」,不再斷言耗時 ≥2700 ms。「不重試」以訊息來源(上游首次失敗之訊息,而非本層重試耗盡後之 `cleanFolderStrict: … after 10 retries`)判定,不用牆鐘門檻,故不受負載影響。(2026-11-02 依 dspec〈自有套件之發布與建置腳本〉撤,改回標準寫法:本層包裝已不存在,「以本層重試耗盡後之訊息區分」之判定隨之作廢;其餘關於上游行為之查證仍屬實)
- **「完全靜默」要加在共同層**:`createDetectDirective.start` 在呼叫各指令之 `create` 之前,已把所有函數設定包成「拋錯時每綁定每鍵 `console.error` 一次再拋回」;`domResize.create` 內無從取消。故以選用參數 `quietKeys`(預設空,其他三個偵測類指令不變)讓列於其中之鍵不提示、仍拋回(由 wsemi `getTrace` 忽略,保持單一擁有者)。測試要同時攔 `console.error/warn/log/info/debug`(只攔 `error` 會漏掉改走其他輸出的缺陷)。
- **排鎖等待可長達一個多小時,取證與編輯不要被它卡住**:本輪排鎖 80 分鐘(他套件獨佔負載試驗持鎖)。取「修前紅」不必凍結 src 等鎖:在 `tmp/<名>/pre` 放修前 src 副本與新測試(相對引用 `../src/js`、`./tools/…` 於副本內仍成立,`node_modules` 由 repo 向上解析),編輯與取證互不牽制;全套、變異、負載各自獨立 `nohup` 排隊,`quiet-run --timeout 14400`(排鎖等待也計入)。
- **變異/取證腳本在排鎖前先乾跑準備階段**:本輪 `comboA.mjs` 因變異 MQ1 以 `\n` 比對 CRLF 檔(`domResize.mjs`、`unit-domResize.test.mjs` 為 CRLF,`createDetectDirective.mjs` 與多數新檔為 LF)而「changed nothing」拋錯,排鎖 80 分鐘後在最後一段中止,只好再排鎖補跑 MQ 一段(又 21 分鐘)。腳本需有「不取鎖、只建副本並驗證每個變異確有改動」之乾跑模式;改檔之比對用 `\r?\n`。
- **p99Max 不是旋鈕**:CPU 壓力試驗以固定 8 個壓力行程施壓,測試行程之事件迴圈延遲 p99 最大值隨當下機器其他負載而異(改造前 373～623 ms、改造後第 1 次 1222 ms、後 4 次 280～316 ms),不能據以宣稱穩定度改善或惡化;失敗率(本輪案前後皆 0)與單案耗時才是判讀依據。

## 2026-10-31 有過場動畫之組件新增 `state` 屬性(cv29)

- **建議書之假設也要逐條對碼驗證**:建議書寫「WSlider 之提示等以 `buildPopper` 為基礎者一併生效」,我照抄進 README/JSDoc/規則帳本;獨立審查者 Grep 才發現 `buildPopper` 只被 `WTooltip` 引用,`WSlider` 自建 `.WPopperFix` 以 `createPopper` 直接建立(`v-show`、無過場),不在其內。以後文件列「一併生效」之組件前,先 `rg -n "buildPopper|WPopperFix" src` 對引用全集。
- **WDialog 開啟含兩段 transform 過場,單看第一個 `transitionend` 會提早落定**:`showPanel` 先給 200ms 過場(opacity/transform),200ms 時清除 `panelStyleShow` 使 transform 由 `scale(≈0.97)` 改為 `none`,舊過場被 `transitioncancel` 取消並立即建立 100ms 新過場(實測 126ms 開始、320ms 取消重建、404ms 結束;opacity 337ms 就先結束)。故落定條件不能是「收到一次事件」,而是「受追蹤元素自身已無進行中之 CSS transition」(`getAnimations()`),事件只作為重查時機。
- **關閉無過場**:WDialog(`v-if`)與浮層(內層 `v-if`、外層 `v-show`)關閉時 7ms 內即移除,無任何 transition 事件;故 `state` 無 `hiding`(建議書要求之 `hiding` 不適用,已列待裁示)。
- **transition-group 之位置在 `moving` 末端才跳**:刪除中間項目時,被刪項目以 `v-leave-active` 留在 DOM 約 500ms(`.WGroupTags-Trans` 恆帶 `transition: all 0.5s`,Vue 以 CSS 時長算結束,實際無任何 CSS transition 事件,由 `setTimeout(timeout+1)` 結束),其後項目於移除瞬間才補位,中途無位移過場。只等 `transitionend` 會漏掉這種情形,故以 `<transition-group>` 之 `@before-enter/@after-enter/@enter-cancelled/@before-leave/@after-leave/@leave-cancelled` 占位(不可綁 `@enter`/`@leave`:Vue 依其形參個數判斷是否由使用者控制結束)。
- **Vue 2 `v-on` 掛在 `<transition-group>` 上之鉤子會經 `extractTransitionData` 傳給每個子元素之 transition**,不是 DOM 事件;驗證接線有效須讓 CSS 位移過場(真實時間)與 Vue 計時器(假時鐘凍結)分離,才能證明「位移過場先結束時仍待進出場」(見下)。
- **Playwright 假時鐘可決定性地分離兩種計時**:`page.clock.install()` 於 `openPage` 之 `opt.clock`,`pauseAt` 後以 `runFor` 推進;只凍結 JS 計時器與 rAF,CSS 過場及其 `transitionend` 仍依真實時間。末端新增(只有 Vue 進場計時器)用 `runFor(100)`→`moving`、`runFor(550)`→`idle` 證明「進出場結束即落定、不待 800ms 後備」;刪除加換序同次更新(`#btnMix`)用凍結 Vue 計時器、真實等 800ms 後仍 `moving` 證明占位生效。單看「刪除+換序後終態位置不變」殺不了 `hold` 變異(不占位時 `release` 之 `check` 與占位時同刻落定),須此法。
- **記錄器之殘留迴圈會污染下一次記錄**:`startRec` 若迴圈與觀察器參照全域 `rec`,前一次 `stopRec` 後尚未執行的 rAF 回呼會在新記錄開始後繼續寫入新記錄(帶舊時基之 `t`),造成「終態後箱體仍變動」之假紅。每次記錄用閉包內自己的物件(迴圈只認自己的 `running`)。
- **合成元素之過場是否建立取決於有無「改變前的計算樣式」**:新建元素後立刻改 `width`,若兩次呼叫之間未繪製,瀏覽器沒有改變前樣式,不建立過場(是否建立隨有無繪製而時有時無,三個單元案例因而偶發失敗)。建立元素後先 `getBoundingClientRect()` 強制計算樣式。
- **單元案例綠不代表走到了被測路徑**:取消事件、占位元素離開 DOM 兩案原本靠後備或上限(6.5s、8.2s)落定,仍在 15s 等待上限內而判綠;要加「落定時刻小於後備下限」之斷言(事件路徑 < 3s)才能分辨。獨立審查者以虛擬時鐘重演才發現。
- **子孫過場不計之案例要讓受追蹤元素自身無進行中之過場**:否則 `isRunning()` 本就為真,拿掉「限定自身事件」之過濾也照綠(變異 M5)。案例改為只觸發子元素過場(`goChild`),斷言子元素過場結束後仍未落定。
- **Vue 攔下之例外不是 `pageerror`**:hook、watcher、computed 內之例外由 `handleError` 轉為 `console.error`,e2e 只斷言 `pageerror` 抓不到;新測試一律斷言 `pageerror`、`console.error`(含 `[Vue warn]`)、`console.warn` 皆空。審查者以純 Vue 腳本發現 `value=null` 時 `changeKeys` 拋錯,才補 `Array.isArray` 守門與 `value=null` 案例。
- **`TaskStop` 停掉背景鏈不會殺 quiet-run 之子行程**:鏈(node)被停後,`quiet-run`(及其 mocha、瀏覽器)仍續跑並持鎖。處置:讀 主控工具之測試鎖目錄內 `web-tests*\owner.txt` 找本套件持鎖者之 pid,`cmd //c "taskkill /F /T /PID <pid>"`,再 `quiet-run --release-stale --cwd <本 repo>` 回收;排隊中之項目(`locks/queue/`)不得手動刪。本機鎖排隊實測 1～4 分鐘。
- **背景鏈執行中不可改 src/test**:`variants.mjs` 於每個變異開始時才由工作區複製 src,中途改檔會使各變異對應不同版本;改動後須整串重跑。變異腳本先乾跑(`dry`)確認每個 `from` 恰出現 1 次,CRLF 檔以 `\r\n` 比對。
- **eslint(`standard` 風格)之 `brace-style` 不容單行 `async () => { await x }`**,測試檔寫成多行;`quote-props` 要求物件鍵引號一致(`e2e-setup.mjs` 加 `'@src'` 時 `vue$` 一併加引號)。

## 2026-11-01 buildPopper 之 `state` 改由 buildPopper 擁有(cv37,Gitea #37)

- **輸出訊號不可與運作所需之設定同列必填**:`_keys` 把 `state`(只供使用端與 e2e 觀察之輸出)與 11 個彈出層運作所需之鍵並列,呼叫端漏宣告即整個彈出層建構失敗(#36 之 w-vditor-vue 全部實例 mounted 拋錯)。判準:這個值由誰寫入?寫入者擁有初值並提供變更訊號,讀取者宣告與否皆可運作。cv29 在 #29 時照建議書加入必填,是把「只新增屬性」誤做成「新增必填契約」。
- **eventemitter3 之監聽器拋錯會外拋給 `emit` 之呼叫端**(wsemi `evem` JSDoc 明載):新增的訊號若在狀態機內發出(`setState` 在 `createTransitionState` 之 `begin`/`settle` 內呼叫),訂閱者一拋錯,`begin` 後半(後備計時器)不執行,`state` 停在 `opening`(變異 M7 實測:15 秒內不落定,後備本應 0.5 秒);`displayPopper` 內接在 `ts.begin` 之後的 `showPopper` 也會被外拋中斷(讀碼推論,未單獨實測)。故 `ev.emit('state')` 外包 try/catch 並 `console.error`;`vo.$emit` 由 Vue 的 `invokeWithErrorHandling` 自行處理,不必包。
- **建構時之初值不發訊號**:此時訂閱者還拿不到 `ev`,且下游(建議檔 repro 的 `vo` 沒有 `$emit`)可能不是完整 Vue 實例;初值由 `getState()` 取、`vo.state` 校正,訊號只發「變更」。
- **直接於 `.WPopperFix` 設屬性(建議 4)不採**:`buildPopper` 對 DOM 只讀、對外輸出一律寫入 `vo` 之資料由樣板綁定;`.WPopperFix` 是呼叫端樣板擁有之節點,`buildPopper` 無法得知重建;與既有 `:state` 綁定並存即雙寫入且同步寫入早於 Vue 渲染一個 tick,會改 R-S1 之時機。詳規則帳本 R-S6。
- **模擬 Vue 實例測 `buildPopper` 之要點**:普通物件即可(`$emit`、`$nextTick` 兩個函數),但 `contentStyle` 與 `show` 須用存取子模擬樣板綁定(寫入 `contentStyle` 後強制 `getBoundingClientRect()`,否則推論 `opacity:0` 與其後 1ms 之 `transition+opacity:1` 可能落在同一次樣式計算而不建立過場、`opening` 期間斷言會空過〔此推論未去掉重排實測〕);存取子須 `configurable: true`,否則「移除某必填鍵」之案無法 `delete`。
- **工作樹為 CRLF、HEAD 為 LF**(autocrlf):變異腳本以多行字串置換須先 `replace(/\r\n/g, '\n')`,否則整串置換靜默失敗(本輪第一次執行即在 M1 以「置換失敗」停下;上一則經驗已記此事,我動工前沒讀到該行——開工前要讀完經驗檔對應段落,不只 Grep 關鍵字)。Edit 工具會保留既有行尾,Write 新檔為 LF,git 會正規化,不必處理。
- **`git archive HEAD src | tar -x -C ./tmp/<夾>`** 是取修前副本之唯讀作法(不 checkout、不 stash),配 `W_SRC_DIR` 即可對修前跑新測試。

## 2026-11-13 測試用瀏覽器改經 w-playwright(pm-cv,排程第 442 項)

- **本套件原本就不直接依賴 `playwright`**:只經 devDependency `w-package-tools-e2e/src/launchChromium.mjs` 取得(`node_modules/playwright` 是它帶入的);所以 package.json 沒有可移除之項,遷移 = 換匯入與呼叫 + 加 `w-playwright`。派工提示詞列的 `e2e-flow` 等 9 檔屬姊妹套件(w-ui-loginout、w-flow-vue、w-maplibregl-vue),本套件唯一啟動點是 `test/tools/e2e-setup.mjs` 之 `launchBrowser`。遷移前先 `Grep playwright|launchChromium` 數啟動點,不依表列檔名。
- **`autoInstall` 不能用 `setBrowserTypeForTest` 驗**:w-playwright 的替身層不自動安裝(缺檔一律 `E_BROWSER_MISSING`),替身根本走不到安裝分支。可驗法:子行程設空的 `PLAYWRIGHT_BROWSERS_PATH`(須在載入 w-playwright 前設,故須子行程)+ `PLAYWRIGHT_DOWNLOAD_HOST=http://127.0.0.1:9`(無人監聽),呼叫 `launchBrowser`:有 `autoInstall` → 約 2 秒後 `E_INSTALL`;無 → 14ms `E_BROWSER_MISSING`。不下載、不啟動瀏覽器,可判別兩種行為。
- **接線測試的修前紅燈**:改前 `launchBrowser` 不經 w-playwright,替身呼叫 0 次,A、B 兩案因 `seen.length === 0` 紅;但此時 `launchBrowser()` 會真的啟動一個 headless shell(舊路徑),測試的 `finally` 須在回傳值不是替身時關閉它,否則 mocha 行程不退出。
- **`npm i -D` 的副作用**:會把 `package-lock.json` 的頂層 `version` 同步為 `package.json` 現值(本次 2.5.50 → 2.5.51,非本輪手改),並讓 `package.json` 結尾多一個換行(原檔無結尾換行)。報告須註明,以免被誤認為改了版號。
- 對 `page.evaluate(() => document...)` 用 `eslint --env node` 檢查會報 `'document' is not defined`(瀏覽器端函數之偽陽性),本套件既有測試亦同。

## 2026-11-14 WExplorer 轉換失敗改發 `error` 事件(wexp430,排程第 430 項第二批)

- **`convertItems` 是在渲染期間被呼叫的**:`WExplorer` 以 computed `changeItems` 於 template 內觸發轉換(`vo.convertItems(vo.items)`),`core()` 為 async,`filepathToTree` 之拋錯變成 rejected promise、由 `.catch` 於微任務接住。所以 `$emit('error')` 天然落在渲染之後;若日後把轉換改成同步並在 computed 內 emit,父層 handler 改響應式資料會在渲染中觸發重繪。規則帳本 R-EXP-ASYNC。
- **「父元件有無接收」於 Vue 2 以 `vo.$listeners.error` 判斷**;`$emit` 在無監聽時為無操作,故一律 emit、另以有無監聽決定是否 `console.error`,不必二選一寫兩個分支。
- **測 `console.error` 須以前綴過濾**:Vue 開發版之警告(`[Vue warn]`)也走 `console.error`,測試頁掛載 WExplorer 時是否有警告取決於 Vue 版本,直接斷言 `logs.error` 為空會把不相干之警告算進來;本檔以 `WExplorer: ` 開頭者為準(`explorerErrors`)。
- **「沒有輸出」之否定斷言不用固定等待**:先等正向事件(`window.errors` 達 n 筆),再做一次 `page.evaluate(() => 0)` 往返(`flush`):CDP 事件依序送達,往返之前發生之 console 與 pageerror 都已到 Node 端。未監聽案則輪詢 `console.error` 出現為同步點。
- **元件級行為於此庫之測法**:無 jsdom,以 `bundleEntry` 把真 `src` 之 `.vue` 打包進真 Chromium(測試頁以 `@src/` 引用,`E2E_SRC_DIR` 指向 `git archive HEAD src` 副本即可對修前跑);父層之 `v-on="listeners"`(computed 回傳 `{ error: handler }` 或 `{}`)是在同一測試頁切換「有/無監聽」之寫法。
- **失敗時畫面不清空是既有行為**:`itemsTrans`、`treeItems` 等之寫入在 `filepathToTree` 成功之後,所以拋錯時保留上一次結果;測試「有效 → 無效 → 有效」實測成立,已寫入 JSDoc 與規則帳本 R-EXP-KEEP。

## 2026-11-22 自 Claude Code 自動記憶提取之舊教訓(原記於 2026-09-29～2026-10-01;處理流程見 `sgud/proc/process.md`)

- **Vue 2.7 對元件用 `v-show`,元件根元素之 `:style` 綁定若含 `display`,元件一重繪就把 `display` 寫回而使 `v-show` 失效**(2026-09-29;2026-11-22 重驗 `WIcon.vue:3` 根元素仍含 `display:flex`、Vue 2.7.16 `updateStyle` 仍對新樣式逐鍵無條件 `setProp`、不與舊值比較):`<WIcon v-show="...">` 於 WIcon 因任一 prop(如 `color`)改變而重繪時,根元素之 `display:flex` 會蓋掉 `v-show` 之 `display:none`.實測(建議文件之修法 2,WButtonCircle 圖示改 `v-show`):先移入再點擊,載入中圖示與原圖示同時顯示、按鈕寬度 30→52px;不經移入直接以程式點擊則正常,純 DOM 最小重現測不出來.以 `v-show` 切換子元件前,先確認子元件根元素之 style 綁定不含 `display`;含者改包一層 `div` 放 `v-show`,或改用他法(如 `pointer-events:none`).驗證用「先移入再點擊」之真實路徑,不可只用純 DOM 重現.
- **`WPanelScrollyCore` 之內容偵測刻意保留 `v-domresize="{tolerancePixel:0}"`**(2026-09-29,commit 94e3529050;2026-11-22 template 註解仍在 `WPanelScrollyCore.vue:39-40`):`domDetect` 預設容差 1 且差值須大於 1 才回報、基準為上次回報值,末段恰差 1px 被吞,面板少 1px 而裁切內容;wsemi 1.9.8 起容差內同向逐 px 變化照常回報,但同向連續第 11 次(`RUN_MAX`)不判定以阻斷單向回授,內容高度動畫恰於該步結束時末值不回報,仍會重現少 1px.本元件單向增長受 `viewHeightMax` 封頂,不需該防護,故保留 0.改偵測設定前先讀該註解,並以 `e2e-hiddenMeasure` 之 panelFit 斷言驗證.
- **比對新舊 wsemi 對示範頁之差異**(2026-09-29 記載之作法,依當時 `vue.config.js` 寫成,現況須調整):`git worktree add ./tmp/wt-base HEAD`,複製目前 `src`,`node_modules` 以 junction 連回主 repo,`vue.config.js` 以 webpack alias 把 `wsemi/src` 指向 `git archive <舊 commit> src` 之解壓目錄,起第二個 dev server 同場景比對;移除 worktree 前先拆 junction(`rmdir`,不可遞迴刪,否則沿連結刪到主 repo 之 `node_modules`)並回驗主 repo 完好.

## 2026-12-04 日曆核心改用 wsemi 日期函數(rwcv,排程第 846 項)

- **`new Date(y, m, 0).getDate()` 不只年份 0~99 有問題,也受主機時區影響**:曾跳過整日之時區(Pacific/Kiritimati、Enderbury 之 1994-12-31;Pacific/Guam 等之 1844-12-31)中,跳過日為月末時該式得 1,整個月只剩 1 個日格。盤查法:以 `Intl.supportedValuesOf('timeZone')` 逐一切 `process.env.TZ`,對照 `setUTCFullYear` 之參考值(本輪 418 個時區、1800~2100 年命中 7 個)。瀏覽器端以 Playwright `newContext({ timezoneId })` 可重現,並斷言 `Intl` 時區與 `getTimezoneOffset()` 已生效。
- **組日字串不要順手換成 `addDay`**:`addDay(月首, day-1)` 對超出當月之日會進位到下月(例:換月後尚未重繪之舊日格被程式點到),舊寫法則組出原字樣。格式組合不是曆法運算,維持字串組合、只補年份位數。
- **WPopup 開啟後再點觸發區不會收合**,測試要點彈窗外(`page.mouse.click`)收合,否則 `waitForSelector(state="hidden")` 逾時。
- **日曆類測試之鑑別力要靠「跳日」案**:只讀跳日當月日格,殺不了「以本機日期重建點選值」與「用本機上月末推首日星期」兩類錯誤實作;須另讀次月日格並點被跳過之日(外審指出)。

## 2026-12-04 星期改 wsemi `getDayOfWeek`(cv866,排程第 866 項)

- **換成「無效回 null」之函數時,超範圍路徑之版面會變**:原自寫 UTC 取法對年份 -1、10000 照算得星期,畫出透明之前方空格(佔 6px 高);`getDayOfWeek` 回 `null`,`i < null` 為 0 次,空格列消失。只比日格數字(忽略空字串)之斷言看不出,要斷言整個格陣列。
- **「改前即正確」之改寫,用打包 alias 換替身做接線測試**:`bundleEntry` 之 `opt.alias` 把 `wsemi/src/getDayOfWeek.mjs$` 指到記錄引數之替身,斷言呼叫引數與回傳值之使用;改前元件不匯入該檔,呼叫 0 次即紅。
- **`.vue` 之 computed 不必開瀏覽器也能窮舉**:以 webpack `target: 'node'` 打包元件、把 `./WPopup.vue$` alias 為 `false`(免 DOM 相依),以假 `this` 呼叫 `computed.calendarCells`;年份 0000~9999 共 120,000 個月單次不到 1 秒,可再以子行程 `env.TZ` 換多個主機時區重跑。
- **新舊元件像素對拍要在升版前先打包舊版**:升 wsemi 後再用舊元件原始碼打包,舊元件會吃到新版 wsemi,不是「改前」;先打包 `old.js` 留著,改完再打包 `new.js` 比對。
- **平行之瀏覽器測試檔共用 `test/_tmp` 父目錄有清理競爭**(外審指出):webpack 之 `mkdirp` 先建子目錄遇 `ENOENT` 再建父、再建子,他檔 `removeBundle` 之 `rmdirSync` 若插在中間即 `ENOENT`。`bundleEntry` 於打包前先 `mkdirSync` 輸出夾使父目錄非空。探針(子行程持續 `rmdirSync` 父目錄)修前 30/30 失敗、修後 0/30。

## 2026-12-08 輸入框值檢測改用 wsemi `chkValue`(wc1208,排程第 920 項)

- **上游移除函數時,「照上游對照表換呼叫」不等於行為不變**:`chkValue` 只回 `ok` 與轉換值,而元件對外之取值(有效時原字串)、無效取值、訊息、`type` 詞彙都是舊函數的行為。把這些收在本套件單一函數(規則帳本七),不取 `chkValue` 之 `v`(會把 `'12'` 轉成 `12`,改變 v-model 型別)。
- **舊函數已被移除時仍可取得作對照**:`git archive <移除前之提交> src` 解到 `./tmp`,舊檔直接 import。同一份「寫死期望表」的單元測試改接舊函數跑一次:應只有刻意變嚴之案轉紅,即證明期望表等於舊行為(不是照新碼抄的)。
- **元件層改前改後對照**:`git archive HEAD src` 之複本把引用改指舊檔,以 `E2E_SRC_DIR` 跑同一支 e2e;紅者應恰為刻意變嚴之案。
- **鍵入值恆為字串**:`<input>` 之 v-model 給的是字串,數值型之判定差異(如 `'any'` 不收數值 Infinity)從鍵入到不了;數值只經 `WTextInt` 之加減鈕(取 `value` prop)進入檢測。
- **升相依而不連網**:`package-lock.json` 依 `node_modules/.package-lock.json` 之條目手改(版本、integrity、dependencies),連帶之傳遞相依條目(本次 `diff2html`)一併改,否則 `npm ci` 以鎖檔不合失敗。

## 2026-12-13 prop 新舊值比對收斂為公開深層模組(cpv1141)

- **deep watcher 之新舊值語意可在 node 內以 `new Vue` 直接驗,不需 DOM**:`new Vue({ data, watch: { opts: { deep: true, handler(nv, ov) {…} } } })`,內部就地 `push` 時處理函數收到 `nv === ov`,換成新物件時為不同參照;`$nextTick` 後取結果即可。接線案因此不必開瀏覽器(Vue 為 devDependency)。
- **`isobj` 之判定以 `Object.prototype.toString` 標籤為準,與 `isEqual` 另有一套類型判定**:類別實例與無原型物件為物件;陣列、`Date`、`Map`、`Set`、函數、包裝原始值皆不是。偽造標籤之陣列(自有且可寫之 `Symbol.toStringTag = 'Object'`)使 `isobj` 為真而 `isEqual` 仍視為陣列,可用來殺「兩者皆為物件」之 `&&` 改 `||` 變異;對 `Map` 以 `defineProperty` 設標籤不可行(屬性不可寫),`isEqual` 不採該標籤。
- **lodash `isEqual` 對無原型物件、一般物件、類別實例之判定不具遞移性**:無原型物件與成員相同之一般物件相等、也與成員相同之類別實例相等,但一般物件與類別實例不等。等價類之池若含無原型物件,逐對比對會與「等價類」前提衝突(首跑紅 1 案);改為池中不放,另以專案案例單獨釘住。
- **等價類池之測法**:每個項目標註等價類,逐對比對 `n × n` 對,期望值由「同類即相等」推得;池後加前提斷言(期望為真、為假之筆數下限),池被改小時不至靜默失去鑑別力。
- **新舊實作逐對比對要兩種模式**:S(兩參數同一參照)與 D(各自建構、不同參照),因本函數對「同一參照」另有一格;笛卡兒積輸入全跑兩種模式後雜湊整個結果表。**採信「差異 0」前先以單點變異驗工具**(8 個變異,含只改一個輸入之格),皆能判為不同才算數。
- **機械變異(`mutcheck`)之標的行**:本函數 5 行語句產生 14 個變異;存活 0 時仍須附表(處置欄空白)。手作變異另補機械變異做不出者(如偽造標籤、只改 `||`)。

## 2026-12-14 重疊切換或更新以最後一次為準(cv333,規則帳本九)

- **成因形狀**:async 函式於 `await`(首次渲染時等 `$el`、等 `wdl`、Worker 轉換、`funFilter` 回 Promise)之後才寫決定性狀態,較早之呼叫因等待較久而後到,覆寫較晚之呼叫。單一呼叫、順序正常之測試全綠,只有「掛載後隨即改值」「大小資料先後設定」「過濾詞快速連改」這類重疊才現形。
- **修法**:`await` 之前 `genID()` 取代號、記於非響應式實例欄位(`vo.___tagXxxNow___`,不宣告於 `data`),每個 `await` 之後比對、被取代即直接 `return`(不設旗標、不清計時器、不改狀態)。代號欄位與既有判定欄位分離(`WDrawer` 之 `tagStateNow` 供 `settleState` 比對,語意不同,不共用)。持鎖者(`WJsonView.lockFromSetData`)只讓最後一次解鎖。
- **套修正前先跑「單次呼叫」回歸**:最後一次為準會使「先寫之值」永遠被後來者蓋掉。`WPanelScrollyCore` 首次渲染時**自發** `update:scrollTop`(0,尚未套用初始值),修前靠遲到之舊值寫回才使初始 `scrollTop=200` 生效;套同款修正後該回歸案轉紅(捲動量 0)。同類且可重現不等於可直接套同款修正;改前先看「無重疊時是否有人依賴遲到之寫入」。該站點因此回退(其後以下節之作法處理;規則帳本 9.4)。
- **重疊測試不用固定延時,以事件或計數同步**:①`WDrawer`、`WListExpandItem` 以 `state` 屬性之變化序列記錄(MutationObserver 式記錄器),等終態出現且靜止;②`WListVertical` 之 `funFilter` 回測試持有之 deferred Promise,由測試決定先後完成;③`WTree`、`WJsonView` 以 Worker 之建立數、已回覆數與最後活動時間判「已靜止」,先等靜止再斷言(Worker 以 Promise 包裝,每個實例發 2 則訊息但只回覆 1 次,故「已發出數等於已收到數」之判準永遠不成立,首版因此每案逾時 90 秒)。
- **Worker 版轉換之完成順序是真的亂序**:大量資料之轉換晚於單一節點,先設大量再設單一節點即穩定重現「大者後到」,不需人為延遲。
- **先紅後綠之取法**:修前複本放 `tmp/<案名>/pre/src`,測試以 `W_SRC_DIR` 選 `src` 目錄(`bundleEntry` 之 `srcDir` 別名 `@src`);同一測試檔對修前複本與修後工作樹各跑數輪(`loop` 腳本),紅者記實際輸出(狀態序列、遮罩、高度、清單內容)。順序正常與單次案修前亦須為綠,證明只有重疊之行為改變。
- **工作樹行尾**:本套件工作樹為 CRLF(索引為 LF,`autocrlf`)。`Edit` 之單行與多行錨點皆保留行尾;`WJsonView.vue` 原有 17 行為 LF(整檔 `mixed`,`git diff` 看不到),改後以逐行計數確認整檔 CRLF,該檔之行尾差異不在 diff 內。改完以 `git ls-files --eol -- <檔>` 與逐行計數核對。
- **掃描範圍之盤點指令**:`git grep -nE "\bawait\b" -- src/components src/js`、`git grep -nE "setTimeout\(|\.then\(" -- src/components src/js`、`git grep -nE "___tag\w+Now___" -- src`(規則帳本 9.1)。同類判定不看函式名,看「決定性欄位是否於 await 後以較早呼叫之輸入寫入」。
- **eslint 之測試檔慣例**:`promise/param-names`(`new Promise((resolve) => …)` 參數須叫 `resolve`)、`lines-between-class-members`(類別方法間空一行)、`multiline-ternary`(模板字串之三元運算子改為查表)。
- **`mutcheck` 之 `.vue`**:自動變異只支援 `.mjs`/`.js`/`.cjs`(`.vue` 列為 skipped),`.vue` 之變異改以 `--custom` 手寫(多行錨點之換行依檔案 CRLF 或 LF 自適應);測試含 `e2e-` 檔須明給 `--test-files`。
- **Git Bash 之反斜線路徑**:傳給 node 之指令引數寫反斜線路徑會被吃掉(`decision-log` 之路徑須寫正斜線)。
- **「多道放棄比對」之每一道各要一個專屬案**:`WTree.setData`、`WJsonView.setData` 有三道比對(解析後、等面板元件後、寫入面板後);只有「大者先設、小者後設」之終態案時,刪掉其中任一道,終態仍是小者(較早者之寫入被另一道或面板自己之後續處理蓋回),`mutcheck` 手作變異第一輪 7 個存活。補案之法:①**停住較早者**——暫時拿掉 `$refs.wdl`(或 `$refs.wt`)使其輪詢等待,較晚者取代後放開,斷言較早者未寫入面板(包裝 `setRows`/`setData` 計次與資料量);②**於較早者寫入面板之當下取代它**——包裝寫入函式,於其內同步改 data,斷言寫入後之後續處理(`defaultToggleItems`、`getLineNumberWidth`)只由較晚者執行一次;③斷言內部 rows(`getRows`)而不只看畫面;④持鎖者另以逐畫面記錄鎖與寫入次數,斷言較早者完成時鎖仍在。
- **終態等價之冗餘比對不為它補案**:`WJsonView.setData` 第一道(解析後)與第二道(等 `$refs.wt` 後)之間只有輪詢、無任何寫入,刪第一道終態相同(`mutcheck` C011 存活,附等價理由);保留之理由是被取代者可早停輪詢。
- **反轉類變異會使測試懸置**:把「被取代即放棄」之條件反轉,所有呼叫皆被放棄、等待終態之測試永不成立;`mocha` 之 describe 層級 `this.timeout(…)` 蓋過命令列逾時,第一輪判為逾時。第二輪加 `--bail` 並以 `W_WAIT_MS=20000` 縮短等待上限,轉為被殺(逾時 0)。
- **`mutcheck` 對 `.vue` 就地改檔**:變異執行中 src 檔暫時為變異版,期間不得編輯 src 與所選測試,也不要依該期間之行號寫文件(`Grep` 到之行號會偏移);跑完以雜湊核對還原(`journal.json` 之 `files[].sha256`)。

## 2026-12-14 `WPanelScrollyCore` 初始 `scrollTop` 變 0 之成因與修法(規則帳本 9.4)

- **成因(探針實測,首次渲染)**:`updateScrollTop(200)` 於 t≈17 ms 呼叫時 `divShell`、`divBar` 尚未存在,`waitFun` 輪詢(20 ms)至 t≈42 ms 才寫入 DOM;其間 `v-domresize` 之 `resizeShell`(t≈36)與 `resizePanel` 以尚未套用之 `divShell.scrollTop`(0)發出 `update:scrollTop(0)`,父層以 `.sync` 收到後 `scrollTop` 變 0,元件隨即以 0 重新呼叫 `updateScrollTop(0)`(同步完成寫入 0);修前遲到之 200 於 t≈42 寫回並由 scroll 事件再發出 200,所以修前「初始 200」靠遲到之舊值生效。只加代號(最後一次為準)時,遲到之 200 被放棄,終態 0。
- **要同時處理兩層**:①較早呼叫後到覆寫較晚者(代號);②首次渲染之自發回寫(未套用之目前值經 `.sync` 取代等待中之初始值)。修法=代號加**待套用值**(非響應式 `___scrollTopWait___`,僅最後一次之呼叫持有;套用後、`divShell` 已不存在、等待失敗時清除,後兩者只由最後一次清除),`resizePanel`、`resizeShell` 於「待套用值存在且與目前 `divShell.scrollTop` 不同」時不發出。
- **遮蔽條件必須含「與目前不同」**:改成「待套用中一律不發出」(V3)時,預設 `scrollTop=0` 之首次渲染事件由 `[0,0,0]` 變成無事件(改變預設行為);含「不同」才使預設 0 之事件不變。測試以決定性之閘控案(替身 `waitFun`)與真實時序案兩邊釘住:真實時序下預設 0 之首次發出時序不穩,補閘控案前,V3 對 14 案之一次實測全過(存活;真實時序案是否殺得掉隨時序而定);補後 V3 於 2 案轉紅(該真實時序案與閘控案)。
- **只在首次渲染才有待套用期間**:非首次之更新,`divShell` 已存在,`waitFun` 首次檢查即成立,待套用期間只有一個微任務,其間不會發生尺寸偵測;故「單次更新之事件」與修前逐項相同(`e2e-scrollyCoreOverlap` 單次回歸案修前亦綠)。
- **決定性造出待套用期間**:`bundleEntry` 之 `opt.alias` 以替身取代 `wsemi/src/waitFun.mjs`(`test/tools/e2e-stub-waitFun.mjs`,先走真實 `waitFun` 再等 `window.__waitGates__[呼叫序號]`),測試以閘門決定哪次呼叫先返回、哪次被拒絕;放行與完成以替身之紀錄(`__waitDone__`、`__waitFailed__`)為事件依據。替身之 alias 鍵須加 `$`(精確比對),替身自身以相對路徑 import 真實 `waitFun`(相對路徑不受 alias 影響)。
- **觸發尺寸偵測要改「元件根元素」之寬度**:測試頁之外框(`#host`)寬度改變不會使元件偵測到變化,因元件根元素自帶固定寬度;改元件根元素之 inline `width` 才使 `resizePanel` 與 `resizeShell` 各再發生一次(首版改外框,6 案每案等待逾時)。每次觸發前先等首次偵測靜止,避免把首次偵測之事件誤當成觸發結果。
- **遮蔽之副作用要補發(重複執行才現形)**:首次渲染「初始 200 但內容不可捲動」時,修前靠被遮蔽之自發發出(`0`)使父層同步為 0;遮蔽後若套用未改變實際捲動值(夾限後仍為 0)就沒有任何事件告知父層,父層停在 200。真實時序案前 5 輪全綠(遲到之尺寸偵測剛好補上),第 6 輪才紅——**含時序之案單次綠不代表穩,交付前須重複執行**。修法:被遮蔽過、套用未改變捲動值且與給定值不同時,清除待套用值時補發 1 次目前值(`clearScrollTopWait`);無遮蔽(非首次渲染)不補發,事件與修前相同(補發條件各以案釘住)。以事件時序(`u:`、`r:` 合併時序)辨識補發:尺寸偵測之發出緊接其 `resize` 事件,補發則否。
- **尺寸偵測不回報「回到先前寬度」**:同一元素寬度 300→260→300 時,第二次改回 300 無任何偵測事件(wsemi 偵測之來回抖動判定,推論;實測無事件);測試觸發尺寸偵測每次取不同寬度(遞減 20)。
- **事件同步之等待**:滾輪之捲動於輸入「之後」才發生,不可只以「一段時間無變動」判定已靜止(靜止判定可在捲動發生前即成立),改等 `emitted` 長度達標或某值出現再等靜止。
- **測試父層一律 `.sync` 回寫,會遮住「待套用值不清除」之變異**:`mutcheck` 自訂變異「套用後不清除待套用值」於首版 23 案存活——父層每收到 `update:scrollTop` 即回寫 prop,元件隨即以新值重設待套用值,使其永遠等於實際捲動量。差異只在**單向 prop**(父層不回寫,如 `WPanelScrolly` 傳 `:scrollTop` 而不用 `.sync`)之使用端:使用者捲動後待套用值仍停在舊值,尺寸偵測被誤遮蔽。補案為測試頁加 `cfg.noEcho`(父層不回寫)之單次回歸案(修前亦綠),補後該變異被殺。**同一組測試只用一種父層接法,就看不到另一種接法才有的差異**;盤點接法軸(`.sync` 回寫、單向 prop)並各給一案。

## 2026-12-17 WTooltip／WPopup 觸發層:tabindex 選項、鍵盤、Esc、觸控(cv347,排程第 1312 項,Gitea #347,規則帳本十一)

- **觸控點選之事件序列**(Chromium,真觸控以 CDP `Input.dispatchTouchEvent` 實量):`pointerover`、`pointerenter`、`pointerdown`、`pointerup`、`pointerout`、`pointerleave`(皆帶 `pointerType: 'touch'`),其後瀏覽器**補發無 `pointerType` 之滑鼠相容事件** `mouseenter`、`mousedown`、`mouseup`、`click`,**不補發 `mouseleave`**——只綁 `mouseenter` 之舊作法因此「觸控點選顯示提示窗且永不隱藏」。判斷補發事件之類型只能靠「最後一次指標事件之類型」(模組層追蹤器),不能靠補發事件本身。
- **真滑鼠之兩組事件互相掩蓋**:真滑鼠進出同時產生 `pointerenter`/`mouseenter`(離開同理),樣板兩者皆綁時,以真滑鼠測任一條綁定被刪都仍綠。須以**合成事件逐一釘住各個綁定**(不冒泡之 `PointerEvent`/`MouseEvent` 派發於觸發層;`e2e-tooltipTouch` 末段、`unit-buildPopperTrigger`)。同一原因造成外審發現之缺陷:非 isolated 組件之顯示狀態只在 `$nextTick` 發出 `input` 後由父層寫回,同一工作內 `vo[keyShow]` 未更新,「已顯示不再顯示」之守衛擋不住,一次真滑鼠進入發出兩次 `input(true)`(規則帳本 R-TRG-DEDUP);測試頁之 `vo` 原一律 `isolated: true`,看不到,須加 `opt.isolated` 切換。**凡被測物有「兩條路徑冪等」之註解,都要以非 isolated 配置實量發出次數,不信「冪等」二字**。
- **`Input.synthesizeScrollGesture` 之 touch 模式於 `hasTouch` 之 headless shell 不捲動頁面**(`scrollY` 維持 0),mouse 模式則是滾輪而非觸控;改以 `Input.dispatchTouchEvent` 之 `touchStart`、多個 `touchMove`(每步 20 px、間隔約 16 ms)、`touchEnd` 手動滑動,捲動開始時瀏覽器對該觸控發出 `pointercancel`,頁面隨之捲動(`touchScroll` 輔助函式)。
- **`user-select` 與 `-webkit-user-select` 於 Chromium 互為別名**:逐一「記原值再設值」時,設第一個後第二個讀到的已是 `none`,還原時就把 `none` 當原值寫回而殘留。須**先全數記錄原值,再全部設值**。`-webkit-touch-callout` 於 Chromium 不支援且不可觀察,測試只斷言 `user-select`。
- **正 `tabindex` 於 Tab 序先於 `tabindex=0`**:`WButtonChip` 內層既有 `tabindex="1"`,真鍵盤 Tab 之到達序與 DOM 順序不同;以真 Tab 測 Tab 序時預期要依此排,不以 DOM 順序。
- **測試頁中浮層內容區貼近觸發層會成為 Tab 序之一環**:內容區內之輸入框在 DOM 上緊跟觸發層,位於觸發層與下一個按鈕之間;單元測試頁之 `addEdges` 把 `.WPopperFix` 移到 `body` 末端(同 `WTooltip` 之傳送),否則 Tab 序多出不屬被測物之停駐點。
- **內聯 `outline: none` 壓過 `:focus-visible`**:原觸發層以內聯樣式設 `outline: none`,任何 CSS 之 `:focus-visible` 規則都無效;改以 scoped CSS(`.WTooltipTrigger { outline: none }` 加 `.WTooltipTrigger:focus-visible { outline: 2px solid #1e88e5; outline-offset: 1px }`)。只有鍵盤聚焦才有外框,滑鼠點擊取得焦點不出現(實量 `rgb(30, 136, 229)`、`2px solid`、offset `1px`,三項皆斷言)。
- **`focusout` 之 `relatedTarget` 在觸發層內即焦點只是於觸發層內移動**,不能當作離開;否則內含兩個按鈕之觸發層在按鈕間 Tab 時提示窗閃隱再顯示。
- **Esc 之單一 `window` 監聽以引用計數登錄**:多實例各自掛監聽會使一次 Esc 同時關掉所有層;改模組層單一監聽(冒泡階段),先關全部已顯示之提示窗並返回,否則只關最上層彈窗(沿用既有遞層取消機制 `checkTriggerEff`),焦點在彈窗內容內時先交回觸發層;不 `preventDefault`、不 `stopPropagation`,並略過 `defaultPrevented` 與 `isComposing`。
- **混合裝置之「最後指標類型」要涵蓋 `wheel`**:`wheel` 無 `pointerType`,觸控螢幕之捲動不產生 `wheel`,故 `wheel` 一律視為滑鼠;否則觸控後改用觸控板滾輪捲動時仍走觸控分支,不依游標座標顯示提示窗(外審發現)。
- **測試名與實際隱藏路徑要核對**:「顯示後觸控捲動立即隱藏」自長按顯示起算,觸控 `pointerdown` 即經 `windowPointerdown` 隱藏,從未走到 `windowScroll` 之觸控分支;刪除該分支測試仍綠。另補「滑鼠移入某列顯示後改以觸控捲動」之案(`touchShown` 為假,只能由該分支隱藏)。**寫「X 時隱藏」之測試前先問「哪一條程式路徑使它隱藏」,並以刪除該路徑驗證測試轉紅**。
- **真滑鼠停在頁面上時,瀏覽器於捲動後補發滑鼠移動,時點隨負載而異(單跑全綠、負載下才紅)**:`e2e-tooltipTouch`「滑鼠移入某列顯示後改以觸控捲動」案原以 `page.mouse` 移入第 3 列,再觸控捲動,斷言無任何提示窗;無負載下最終樹之 8 次執行(單跑 5、全套 3)與先前各輪皆綠,以 6 個忙迴圈行程壓測時 3 次中紅 2 次(第 8 列之提示窗顯示)。以探針記 window 層事件,負載下於捲動後約 370 ms 出現 `pointerover`、`mouseover`(`pointerType` 為 `mouse`,座標為停留之滑鼠位置),即瀏覽器為更新游標下之列補發之滑鼠移動,提示窗依滑鼠顯示他列為正確行為,非缺陷;無負載時 3 秒內不補發。改以合成滑鼠事件(瀏覽器無滑鼠位置)後穩定。**凡測試同時有真滑鼠與其後之頁面捲動,而斷言「捲動後無提示或無 hover」者,都要在負載下重複執行**;全套連跑 3 次與閒置下單跑 5 次都看不到,直到做 CPU 壓力試驗才現形。
- **`.vue` 之變異**:`mutcheck` 不處理 `.vue` 之 template 與 script;以 `W_SRC_DIR` 指向 `src` 副本(測試經 `bundleEntry` 之 `srcDir` 別名),寫驅動腳本逐一對副本做「錨點必須恰出現一次」之字串替換(依檔案 CRLF 或 LF 自適應),跑相關測試檔,最後驗副本與工作樹之 sha256 相同;工作樹之 `src` 全程不動,故不受「變異期間不得編輯」所限。本輪 `.vue` 40 項殺 39(另加 `windowScroll` 觸控分支 3 項,共 43 項殺 42),唯一存活為 `.WTooltipTrigger { outline: none }`:Chromium 之使用者代理樣式只對 `:focus-visible` 畫焦點環,滑鼠點擊焦點本就無環,而鍵盤焦點被 scoped 之 `:focus-visible` 規則覆蓋,故該規則只在不支援 `:focus-visible` 之舊瀏覽器有作用,判等價並保留為後備。
- **`mutcheck` 對「釋放與清除類」變異之存活要以事件監聽生命週期案殺**:抽樣 150 個變異存活 36 個,近半為 `destroy`、`releasePointerTracker`、`releaseEsc` 與計時器清除之刪除或反轉(測試只驗行為不驗資源是否歸還,刪了照綠)。補案作法:對 `window.addEventListener`、`removeEventListener` 加旁路計數,驗兩個實例先後建立與銷毀時**每種事件之註冊與移除次數**及 `capture`、`passive` 選項之確切 map;計時器則驗「他途徑隱藏後、再次按住後、銷毀後」殘留計時不再觸發。補 18 案類變異後重跑殺 17,餘者為不可達之等價。
- **等價之判定要附可重跑之證據**:①初始欄位刪除成 `undefined`,逐一盤點該欄位全部讀取處皆為真假判斷或 `!== null` 後接 `clearTimeout`(對 `undefined` 為 no-op),以 `git grep` 列讀取處;②預設值變異(`get(…, '')` 改別值)以小腳本窮舉輸入證明判定結果相同;③`evShow` 之 `from` 引數無讀取處;④釋放函式只在 `tracked` 守衛內呼叫,下限夾取(`Math.max`)不可達,守衛本身以案釘住。**等價不等於「看起來沒差」,須列盤點指令或窮舉輸出**。
- **存活之歸因要看被刪處之「上一層」**:一個存活變異常是兩道互為備援之保護之一(如 `destroy` 之 `tracked` 守衛與 `release` 內之下限夾取),各自刪除都存活;須對兩道各補一案或證明其一不可達,不能各自記為「無影響」。
- **`editable` 轉 false 時顯示中之浮層不會自行收回**(第 2 輪,Gitea #347):`buildPopper` 之 `updateValue`、`triggerEvent`、`evHide` 於不可編輯時皆直接跳出,`displayPopper` 雖算 `vo.editable && vo[keyShow]`,卻只由 `updateValue` 呼叫,故轉 false 時無人呼叫它,提示窗或彈窗留在畫面上。收回須由元件(watch `editable`)主動呼叫 `ev.evEditableOff`,且要於 `$nextTick` 發出 `input(false)`:非 isolated 之外部值(`v-model`)否則停在 true,日後再顯示時外部值不變、無法再顯示。**凡新增「某條件為假即整個流程直接跳出」之守門時,先問守門前已進行中之狀態由誰收尾**。
- **移除 `tabindex` 後焦點之去向與 `focusout` 之時點要實測,不憑推論寫進註解**:本輪先把「`tabindex` 被移除而失去焦點時瀏覽器不送 `focusout`」寫進註解與規則帳本草稿,後以探針實測(Chromium headless shell,焦點在有 `tabindex` 之 `div` 上,移除屬性,等兩個 `requestAnimationFrame`):`blur` 與 `focusout` 於下一幀各送一次,焦點落回 `body`。故 `evEditableOff` 自行清除 `focusVisible`、`escDismissed` 之保證只涵蓋送出前之空窗與不送出之引擎(後者未驗);真瀏覽器流程中 `evFocusout` 隨後也會清除。單元測試之案(焦點留在觸發層、不派發 `focusout`)釘住的是前者,e2e 之案走真流程。**寫「瀏覽器會(不會)…」之註解前先寫五行探針實測**。
- **以 `:editable` 綁「有無提示文字」之內部元件,在 `editable` 為 false 不佔停點之規則下要再逐一盤點其內容是否可操作**:`WShellEllipse` 之左右圖示可點(`click-left`、`click-right`),無提示文字時提示窗 `editable` 為 false、觸發層不帶 `tabindex`,圖示即無鍵盤路徑;改由圖示外層 wrapper 以 `:tabindex="hasLeftIconTooltop?null:0"`(右同)補一個停點,每個圖示恆為一個停點。`WButtonCircle`、`WButtonChip`、`WProgressCircle` 之內容本身即停點或無可操作內容,不需補。
- **`ev.emit` 與 `vo.$emit` 之雙發慣例,兩條路都要有斷言**:新增之 `evEditableOff` 發出 `input(false)` 時,`mutcheck` 之 `ev.emit(evNameValue, false)` 三個變異(刪呼叫、換事件名、換值)存活:單元測試頁只記 `vo.$emit`,無人以 `ev.on('input')` 接收。補一案以 `ev.on('input', …)` 收集值並斷言序列為 `[true, false]` 後,3 個皆被殺。下游以自有 `vo` 呼叫者多走 `ev.on`,不是 `vo.$emit`。
- **`mutcheck` 不產生「賦值敘述之刪除」與「`if` 守門整段刪除」**:新函式 `evEditableOff`(約 33 行)以 `--at` 限定行範圍只得 15 個變異(另 6 個被略過),`_vo.focusVisible = false`、`vo[keyShow] = false`、`if (vo.editable) { return }` 皆不在其內;以自寫驅動(錨點置換,同上列 `.vue` 作法)補 7 項(B01～B07)與 `.vue` 13 項,共 20 項全殺。其中 `mutcheck` 之 `from` 引數變異(`displayPopper(from)` 之 `from`)為等價:`displayPopper` 本體無讀取處。
