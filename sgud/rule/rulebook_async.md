# 規則帳本(非同步更新與錯誤事件)

本檔自 `rulebook.md` 分出(2026-12-19 只搬移,節號與標題不變);索引與本檔之用途見 `rulebook.md`。

## 五、WExplorer 轉換 items 失敗之錯誤處理:以 `error` 事件交給父元件

> 狀態:**生效**(2026-11-14 wexp430,排程第 430 項第二批之下游調整;未發布)。來源:wsemi 1.9.60 起 `filepathToTree` 遇無效項目、重複路徑、資料夾與檔案同名、路徑段含分隔符號時拋出明確錯誤(訊息為固定詞彙加第幾個項目,不含路徑);使用者 2026-11-14 裁定:元件層發出 `error` 事件,父元件未接收時才 `console.error` 一行。原行為為 `.catch(console.log)` 靜默吞掉。

### 5.1 單一擁有者與站點全集

- 擁有者:`src/components/WExplorer.vue` 之 `convertItems`(本套件唯一呼叫 `filepathToTree` 之元件)。盤點:`rg -n "filepathToTree" src`(命中:`WExplorer.vue` 之 import 與 `convertItems`,另 `src/js/filepathToTreeWk.mjs` 為 worker 包裝,`WExplorer.vue` 內僅留註解,未使用)。
- 慣例沿用:`WGroupTags`、`WTextInt`、`WTextIntCore` 以 `$emit('error', …)` 交給父元件。

### 5.2 規則

- **R-EXP-EMIT**:`convertItems` 之 `core()` 失敗(`filepathToTree` 拋錯,及 `core()` 內其餘拋錯)一律 `vo.$emit('error', err)`,帶出原 Error 物件(不改寫、不包裝);無論父元件是否監聽皆 emit。
- **R-EXP-CONSOLE**:父元件未監聽 `error`(以 `src/js/hasListener.mjs` 判斷,見 R-IME-LISTEN)時,另以 `console.error` 輸出**恰一行** `WExplorer: <err.message>`(`err` 非 Error 時輸出 `String(err)`);已監聽時不輸出,避免重複。理由:錯誤不得被靜默吞掉。
- **R-EXP-ASYNC**:emit 與 `console.error` 只在 `core().catch` 內執行:`convertItems` 由 computed `changeItems` 於渲染時呼叫,不得於渲染期間同步 emit(父層 handler 若改響應式資料會在渲染中觸發重繪)。
- **R-EXP-VALID**:資料有效時不發 `error`、不輸出 `console.error`,畫面與行為同改前。
- **R-EXP-KEEP**:失敗時不清空畫面,維持上一次成功轉換之結果(`itemsTrans`、`treeItemsFolder`、`treeItems`、`kpPath` 之寫入在 `filepathToTree` 成功之後);之後 `items` 改回有效即照常重建,不再有新的 `error`。此為既有行為,JSDoc `@vue-event error` 已載明。
- **R-EXP-PATH**(2026-12-29;晚於 2.5.125):刪除、改名、移動以路徑分段判定範圍:資料夾含其本身與「該路徑加 `/`」開頭者,名稱只是開頭相同者(如 `/data` 與 `/data2`、`/data.txt`)不動;檔案只及於該檔案本身。同一路徑同時有檔案與資料夾時,只處理使用者所選之種類。路徑結尾之 `/` 略去後比對;移動與改名所得之路徑結尾沒有 `/`(原項目帶有者亦同;晚於 2.5.127),故成為最上層之資料夾其路徑為空字串,與轉換時對 `''` 與 `'/'` 之處置相同(兩者皆視為最上層)。單一擁有者 `src/js/explorerItems.mjs`(`isItemIn`、`deleteItems`、`moveItems`),`WExplorer` 不另行比對路徑字串。

### 5.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-EXP-VALID | `e2e-explorerError`「資料有效時行為不變」2 案 | 有/無監聽 `error`:渲染出資料夾名 `data`、`errors` 0 筆、無 `WExplorer: ` 開頭之 `console.error`、無 pageerror |
| R-EXP-EMIT、R-EXP-CONSOLE(已監聽) | 同檔「轉換失敗: 父元件有監聽error」5 案 | 路徑重複、資料夾與檔案同名、項目缺 `type`、路徑段含 `❯`、項目非物件各一:恰 1 次 `error`、為 `Error` 實例、message 符合 `^invalid fps\[\d+\]`、不含路徑特有字串、無 `console.error`、無 pageerror |
| R-EXP-EMIT、R-EXP-CONSOLE(未監聽)、R-EXP-ASYNC | 同檔「轉換失敗: 父元件未監聽error」5 案 | 同上 5 種輸入:`WExplorer: ` 開頭之 `console.error` 恰 1 行、單行、符合 `^WExplorer: invalid fps\[\d+\]`、不含路徑特有字串、無 pageerror |
| R-EXP-KEEP | 同檔「資料更新」1 案 | 有效 → 無效(恰 1 次 `error`,畫面仍含上一份之 `data`)→ 另一份有效(渲染出 `other`,`error` 仍 1 次,無 `console.error`) |
| R-EXP-PATH | `unit-explorerItems`(11 案,含隨機路徑集合對照逐段比對之參考實作、結果路徑之尾斜線)、`e2e-explorerOperate`(5 案,真滑鼠刪除、改名、拖曳) | 名稱開頭相同之資料夾與檔案保留、同路徑之檔案與資料夾互不影響、子項目一併更動、最上層、不改動輸入 |

- 測試頁 `test/tools/e2e-entry-explorerError.mjs`;`e2e-explorerError` 之 `E2E_SRC_DIR` 環境變數可指向修前或變異副本之 `src`(分辨力驗證用,預設工作區 `src`)。
- 有效性證明(2026-11-14 wexp430 實測):修前(HEAD 之 `src`,`git archive` 副本)2 綠(資料有效之兩案,行為本就不變)11 紅;變異:M1 移除 `$emit` → 6 紅(已監聽 5 案 + 資料更新案);M2 恆輸出 `console.error` → 6 紅(已監聽 5 案 + 資料更新案);M3 `console.error` 改 `console.log` → 5 紅(未監聽 5 案)。

### 5.4 已知限制(文件化)

- `core()` 內 `showTreeFirstFolder` 之拋錯亦走同一個 `.catch`,同樣以 `error` 事件發出(不另分流)。
- `error` 事件只帶 Error 物件,不另帶項目索引欄位;索引在 message 內(如 `invalid fps[2].path: …`)。
- 同檔 `triggerClickTreeFolderById` 之 `console.log('invalid id', id)` 屬呼叫端傳入無效 id 之防呆,非轉換失敗,不屬本節,未改。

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
| `src/components/WTree.vue` `setData` | `___tagSetDataNow___` | `getRowsFromData`、`waitFun(wdl)`、`wdl.setRows` 各之後;另見 R-LW-ONE、R-LW-FAIL、R-LW-GONE | `e2e-treeDataOverlap`(WTree 7)、`unit-treeData` |
| `src/components/WTree.vue` `updateSelections`(還原勾選) | `___tagSelectionsNow___`(結束時清除;`setData` 開始與元件移除時亦清除,使進行中者作廢) | `waitFun(wdl)`、`wdl.processItems` 各之後,及延後 20 毫秒送出之當下;被取代者之列可能已改寫,由 `___restorePending___` 使較晚者重做。何時可送出見 R-ITM-SEL | `unit-treeData`〈還原勾選不清空父層之勾選〉 |
| `src/components/WJsonView.vue` `setData` | `___tagSetDataNow___` | `parseData`、`waitFun(wt)`、`wt.setData` 各之後;`finally` 只讓最後一次解鎖 `lockFromSetData`;另見 R-LW-ONE、R-LW-GONE | `e2e-treeDataOverlap`(WJsonView 8)、`unit-treeData` |
| `src/components/WColorSelect.vue` `openEyeDropper`(螢幕取色) | `___tagEyeDropperNow___` | `EyeDropper.open()` 之 `then`、`catch`、`finally` 各自開頭;收合與銷毀由 `cancelEyeDropper` 作廢代號後才 `abort`,取色中不重複啟動 | `e2e-colorSelect`(螢幕取色各案) |
| `src/components/WPanelScrollyCore.vue` `updateScrollPos`(`updateScrollTop`／`updateScrollLeft` 之共同實作) | 各軸各自持有:`___tagScrollTopNow___`／`___tagScrollLeftNow___`(另持待套用值 `___scrollTopWait___`／`___scrollLeftWait___`,見 R-LW-PENDING;欄名集中於 `AXES`) | `waitFun(divShell、捲軸)` 之後(寫入捲動值前);放棄者不改待套用值 | `e2e-scrollyCoreOverlap`(24)、`unit-panelScrollyDirection` |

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
| **R-LW-ONE** | 較早者之工作本身耗時或占資源(如每次轉換建立一個 Worker)者,同一元件同時最多一個執行中與一個等待中:執行中又變更者只記最後一次,執行中者結束後再執行一次;被取代之等待者不執行,其呼叫隨即完成。副本仍於呼叫當下取得。單一擁有者 `src/js/createLatestTask.mjs`(2026-12-29;晚於 2.5.125)。 |
| **R-LW-FAIL** | 以新結果取代舊結果者,於新結果備妥後才取代:轉換失敗時保留前一次之資料與畫面,仍可操作,錯誤照既有出口輸出。給非陣列非物件而清空者不屬失敗(2026-12-29;晚於 2.5.125)。 |
| **R-LW-GONE** | 元件移除即作廢進行中者:`beforeDestroy` 清除代號、捨棄等待者;其後不寫全域記憶體,等待 `$refs` 之輪詢(`waitFun`)以「已移除」為結束條件之一,不空等至次數用盡。等待 `$el` 者不適用(移除後仍存在,輪詢即結束)(2026-12-29;晚於 2.5.125)。 |

### 9.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-LW-TAG、R-LW-QUIET、R-LW-TEST(`WDrawer`) | `e2e-drawerOverlap`(8 案) | 重疊:掛載 `value=true`(浮動與非浮動)後於 `$nextTick` 改 `false`,終態 `hidden`、抽屜不在可視範圍、無浮動遮罩;依序改 `false` 再 `true` 以最後一次為準;反向(`false` → `true`)。單次:真按鈕開關、`autoSwitchToHide`、`autoSwitchToShow`、初始 `value=true`(掛載時待決之切換不被放棄)。以 `state` 屬性事件序列同步 |
| R-LW-TAG、R-LW-TEST(`WListExpandItem`) | `e2e-expandItemOverlap`(4 案) | 重疊:掛載 `active=true` 後 `$nextTick` 改 `false`,終態 `collapsed`、內容區高度 0(不得殘留展開高度);反向。單次:初始 `active=true`、點標題列展開再收合 |
| R-LW-TAG、R-LW-TEST(`WListVertical`) | `e2e-listVerticalOverlap`(5 案) | 以測試持有之 Promise 控制 `funFilter` 完成先後:`query` 由 `x` 改 `b`,較早者較晚完成,清單為 `b` 之結果且不再為 `x` 發出後續過濾呼叫;順序正常;單次非同步過濾與內建關鍵字過濾 |
| R-LW-TAG、R-LW-UNLOCK、R-LW-TEST(`WTree`、`WJsonView`) | `e2e-treeDataOverlap`(共 15 案:各元件 7 案加 `WJsonView` 上鎖 1 案) | 以 Worker 建立數、已回覆數與最後活動時間判靜止:大量資料(較慢)先設、單一節點(較快)後設,面板與內部 rows(`getRows`)皆為單一節點;反向(順序正常);單次小、單次大;大量資料靜止後再設單一節點。**逐道比對專屬案**(由 mutcheck 存活者補入):①較早者轉換完成後停在等待面板元件(以暫時拿掉 `$refs.wdl` 或 `$refs.wt` 使其輪詢),較晚者取代,放開後較早者不得寫入面板(包裝 `wdl.setRows`、`wt.setData` 計次與資料量);②較早者寫入面板之當下(包裝內同步改 data)被取代,較早者不得執行寫入後之後續處理(`defaultToggleItems`、`getLineNumberWidth` 只由較晚者執行一次);③`WJsonView`:較早者(已被取代)先完成時,較晚者寫入其內 WTree 之前須維持上鎖(逐畫面記錄 `lockFromSetData`) |
| R-LW-TAG、R-LW-QUIET、R-LW-TEST(`WColorSelect` 螢幕取色) | `e2e-colorSelect`、`e2e-colorSelectFlat`(螢幕取色各案,以替身控制完成先後) | 取色中收合或銷毀:中止訊號已發出、載入狀態已重設、之後才到之顏色不採用且主控台無輸出;收合後重開再取色,前一次遲到之結果不改本次之顏色與載入狀態;取色中再點不重複啟動;正常取色照舊 |
| R-LW-TAG、R-LW-QUIET、R-LW-PENDING、R-LW-SINGLE、R-LW-TEST(`WPanelScrollyCore`) | `e2e-scrollyCoreOverlap`(24 案) | 重疊:初始 `0` → `200`、`200` → `0`、`200` → `300`(掛載後 `$nextTick` 改值,終態為最後一值,遲到之舊值不得寫回、不發出);順序正常(連續兩 tick `300` 再 `50`)。單次回歸(修前亦綠):初始 `200` 不再改、靜止後各改一次且各發出恰 1 次、真滑鼠滾輪、父層不回寫(單向 prop)時使用者捲動後改變尺寸仍各發出目前捲動值(待套用值套用後即清除)、設定捲軸條、初始超過範圍(夾在最大值)、內容過短(初始值時父層同步為 `0`;非首次渲染之外部改值不補發)。首次渲染尺寸偵測:初始 `200`、`5000` 時父層不得收到尚未套用之 `0`;初始 `0` 時事件不變。**閘控案**(以替身 `waitFun`〔`test/tools/e2e-stub-waitFun.mjs`〕依呼叫序號等閘門放行或拒絕,事件同步):更新仍在等待時發生尺寸偵測不發出;待套用值等於目前時照發;較晚者先完成、較早者後到不寫回;較早者先返回或先失敗時較晚者之待套用值仍在;最後一次之等待失敗或內容不可捲動而套用未改變捲動值時,待套用值清除並恰補發 1 次目前值(以事件時序辨識補發與尺寸偵測之發出),其後尺寸偵測逐處理函數照常發出 |
| R-LW-ONE | `unit-createLatestTask`、`unit-treeData`〈連續變更〉 | 執行中連續再給:前者不執行並隨即結束,只有最後一次執行;執行失敗者不影響等待者;真 Worker 計同時存在之個數,最後顯示最後一筆 |
| R-LW-FAIL | `unit-treeData`〈轉換失敗與清空〉 | 給不能送入 Worker 之資料:列與畫面為前一次,仍可勾選與收合;其後給有效資料即更新;給 `null` 者清空 |
| R-LW-GONE | `unit-treeData`〈移除〉、`unit-controlBehavior`〈掛載後立即移除〉 | 掛載後立即移除、改資料後同時移除:全域記憶體無殘留、未清除之計時器為 0。後者為 `WPanelScrolly`、`WTextarea`,及 `WColorPickHue`(掛載時畫布已在,原為移除後仍繪製而輸出錯誤) |

- 等待 `$refs` 之站點全集:`rg -n "waitFun\(" src/components`(`WTree` 2,另 1 處等新的列換上、`WJsonView` 2、`WPanelScrollyCore`、`WTextareaCore`、`WColorPickHue` 各 1;`WDrawer`、`WListExpandItem` 為等待 `$el` 或自帶上限)。
- 重疊案之修前紅(2026-12-14 實測,修前複本):`WDrawer` 狀態序列 `hidden → hiding → opening → opened` 且抽屜在可視範圍、遮罩在;`WListExpandItem` 內容區高度 120 且 inline `height: 120px`;`WListVertical` 清單 `apple, banana`(應為 `banana`);`WTree`、`WJsonView` 面板顯示遲到之大量資料。順序正常與單次案修前亦綠(證明只有重疊之行為改變)。
- 代號比對之逐項變異(`--custom` 手寫,各站點刪除與反轉比對)見 `sgud/state/state.md` 最近一次驗證。

### 9.4 已知限制(文件化,待裁示者另列)

- **`WPanelScrollyCore.updateScrollTop` 已套用(2026-12-14;2.5.105 起),行為差異限首次渲染**:成因分兩層,只修第一層會使「初始 `scrollTop=200` 且不再改」由綠轉紅(終態 0)。①`waitFun(divShell、divBar)` 之後以閉包內之舊 `scrollTop` 寫入,較早呼叫後到覆寫較晚者(代號,R-LW-TAG);②首次渲染時 `divShell` 尚未存在,初始值須等待(輪詢週期 20 ms)才套用,其間尺寸偵測(`resizePanel`、`resizeShell`)以未套用之 `divShell.scrollTop`(0)發出 `update:scrollTop`,`.sync` 回寫使父層之 `scrollTop` 變 0、立即以 0 重新呼叫 `updateScrollTop`,於最後一次為準之下取代等待中之 200。修前靠遲到之舊 200 寫回才使初始值生效。修法為代號加待套用值(R-LW-PENDING):待套用值存在且與目前 `divShell.scrollTop` 不同時,兩處尺寸偵測不發出。
  - **事件差異**(唯一之對外行為變更,視為缺陷之修正):初始 `scrollTop` 非 0 時,首次渲染不再發出尚未套用之 `update:scrollTop(0)`(初始 200 → 修前 `[0, 0, 0, 200]`,修後 `[200, 200]`;初始 5000 超過範圍 → 修前 `[0, 0, 600, 600]`,修後 `[600, 600]`;內容過短不可捲動 → 修前 `[0, 0, 0]`,修後套用時補發 1 次 `0`,其後隨尺寸偵測之時序可再有 `0`);終態與修前相同,重疊案之終態由錯誤之舊值改為最後一值。初始為 0(預設)時待套用值等於目前,事件不變;靜止後之單次更新、真滑鼠滾輪、捲軸條、外部改值之事件與修前逐項相同(`e2e-scrollyCoreOverlap` 單次回歸案修前亦綠)。
  - **遮蔽僅發生於首次渲染**:非首次之更新,`divShell` 已存在,`waitFun` 於首次檢查即成立,待套用期間只有一個微任務,其間不會發生尺寸偵測。待套用值之清除覆蓋全部路徑(套用後、`divShell` 已不存在、等待失敗〔僅最後一次之呼叫清除〕),閘控案逐路徑釘住;未清除將使尺寸偵測永久不發出。
  - 替代方案(未採):只加代號(單次案轉紅,已驗證);等待後改讀即時 `prop`(重疊案仍紅:父層已被自發之 0 改寫);不論是否相同一律遮蔽(預設 0 時事件改變,為較大之行為變更);移除尺寸偵測之 emit(對外事件變更較大,須裁示)。探針序列與紅燈證據於本輪另存,不入庫。
- **`WDrawer` 之 `settleState` 與雙呼叫路徑**:`autoSwitchToHide`、`autoSwitchToShow`、`ckToggle` 先呼叫 `toggleValue` 再發 `input`,父層回寫 `value` 後 `changeValue` 又呼叫一次(同值);兩次重疊時較早者被放棄、較晚者到底,終態與修前相同,僅少一次重複之階段計時。`settleState` 與 `tagStateNow` 之判定未動(狀態缺口 5 仍在)。2026-12-24 起,掛載後之初次寬度判定(`switchByWidth`,`rulebook_components.md` 二十一)亦為 `toggleValue` 之呼叫端:掛載時即開啟者初始即為 `opened`,不呼叫 `toggleValue`(晚於 2.5.130),因過窄收合者 `state` 為 `opened → hiding → hidden`;`toggleValue` 開啟時若先行判定而收合,同樣以代號比對放棄本次開啟。掛載階段(R-DA-6)之收合直接視為過場已結束,`settleState` 不等 `transitionend`;其間之開啟直接為 `opened`,不經 `settleState`,寫入 `opened` 之前已清除先前收合所排之全部計時器並換新 `tagStateNow`,較早之收合不得於其後落定為 `hidden`。
- `WTree.setData`、`WJsonView.setData`:資料非陣列或物件時,該次呼叫仍於進入時取代前一次之代號(較早者放棄、本次回錯誤訊息);要改為不取代,須先判型別再取代號,未做。
- `WDrawer` 之 computed `changeValue` 內含副作用(呼叫 `toggleValue`、寫 `valueTrans`),本輪不重構,僅提案。
- 非同類站點(2026-12-14 逐筆判讀,理由):`WDynamicList` `setRows`(已有鎖加 `rowsTemp` 之最後一次為準)、`processItems`(`fun` 同步改共用 items,以呼叫序為準)、`refreshCore`(等延遲先進先出,await 後讀即時狀態);`WTree` `filterItems`(`filterRunning` 加 `filterPending` 重跑最新狀態,已為最後一次為準)、`toggleItemByFun`、`operateItem`(各次呼叫皆為須生效之命令);`WExplorer` 之 `cb` 回 Promise 後觸發點擊(命令);`WColorPickHue.plotBackground`(await 後讀即時 props 重繪,可重入且冪等);`WImageLazy`(讀即時 `url`,改變 `url` 時取消等待中之重試,見第二十七節);`WTextSuggestCore.triggerAll`、`WDialog` 振動與 `buildPopper` 之裝飾性計時、`WExplorer` 之延遲 emit(計時固定、先進先出,不決定終態);`createTransitionState`(自帶代號)。
- 疑似同類但未重現(只列出,未動;原列之 `WTree` `updateSelections` 已於 2026-12-29 加代號,見 9.1):`WTree` `checkItems` 於 `await wdl.processItems` 之後寫 `selectionsTrans`(快照於 `fun` 內依呼叫序建立;`processItems` 內 `refreshCore` 之等延遲為先進先出,實務上較早者先完成,未造出較早者後到之探針);`WColorSelect.openEyeDropper` 於 Promise 回呼寫 `valueNew`(取色視窗為瀏覽器所有,未驗證能否同時開兩個,無法於測試環境造出重疊)。日後要補探針,先以 9.1 之盤點指令確認站點仍在。

## 二十七、圖片無法載入:停止載入中圖示,以 `error` 事件交給父元件

> 狀態:**生效**(2026-12-29 im1912,Gitea #433;晚於 2.5.126)。原行為:`WImageLazy` 重試用盡後仍顯示載入中圖示,父元件無從得知;`WImageCascading` 只以 `console.log` 輸出含網址之事件物件。寫法沿用第五節之 R-EXP-EMIT、R-EXP-CONSOLE。

### 27.1 站點全集

盤點:`git grep -nE "<img|createElement\('img'\)|new Image\(|url\(|cssUrl\(|domShowImages\(" -- src/components src/js`(命中 18 行:下表 7 個元件 11 行,`src/js/cssUrl.mjs` 之說明與實作 7 行;`src/App*.vue` 為示範頁,不計)。

| 站點 | 失敗時使用者所見 | 父元件能否得知 |
|---|---|---|
| `WImageLazy` 之 `<img>` | 重試期間為載入中圖示;用盡後為 slot `error` 之內容,未給者留白 | 能(R-IME-LAZY) |
| `WImageCascading` `getImgSize`(量測尺寸之下載) | 該張不列入,其餘照常排列 | 能(R-IME-CASCADING) |
| `WImageCascading` 卡片內之 `<img>` | 已量得尺寸而顯示時再次請求失敗者(伺服器禁止快取且其後失敗),為瀏覽器之破圖圖示 | 能(R-IME-CARD) |
| `WImageViewer` 之 `<img>` | 瀏覽器之破圖圖示 | 能(R-IME-VIEWER) |
| `WImageCascading`、`WImageViewer` 點開之檢視器(`domShowImages`) | 檢視器開啟而一直顯示載入中圖示 | 不能(由 `wsemi` 之 `domShowImages` 顯示,已知限制) |
| `WSegmentsVertical` 之區塊背景圖 | 該區塊無背景圖 | 能(R-IME-SEGMENTS) |
| `WColorPickAlpha`、`WColorPickStripe`、`WColorSelectFlatCore` 之棋盤底圖 | 不會發生:內建之 data URI,不請求網路 | 不適用 |

### 27.2 規則

- **R-IME-LAZY**:`WImageLazy` 首次失敗後每隔 2 秒重試,至多 `numRetryMax` 次;仍失敗者移除 `<img>` 與載入中圖示,`$emit('error', err, { url, numRetry })` 恰一次。`err` 為 `Error`,訊息為 `can not load image after <次數> retries`;`numRetry` 為已重試之次數。重試期間之失敗不送、不輸出、不顯示 slot。用盡後顯示 slot `error`(slot props 為 `url`),未給者留白。
- **R-IME-CONSOLE**:父元件未監聽 `error` 時另以 `console.error` 輸出恰一行 `<元件名>: <err.message>`,已監聽者不輸出。訊息與主控台輸出皆不含網址:其查詢參數可能帶有權杖。
- **R-IME-RELOAD**:改變 `url` 即清除失敗狀態、重試次數歸 0 而重新載入,並取消等待中之重試。未取消者,新網址之失敗晚於舊網址所排之重試時,新網址少一次重試。計時器不宣告於 `data`:`url` 之處理在計算屬性 `changeUrl` 內,於其中讀取響應式之計時器,排定重試即觸發該計算屬性而使次數重設,永遠不會用盡。
- **R-IME-KEEP**:可載入之圖片(含重試後才載入者)之畫面與事件不變;`url` 為空字串者顯示載入中圖示,不請求、不送事件。
- **R-IME-GONE**:元件於顯示前之延時內、等待重試期間或下載期間被移除者,清除計時器,其後不請求、不送事件、不輸出。父元件於 `error` 之處理函數內移除元件或改變 `url` 者,無錯誤。
- **R-IME-CASCADING**:`WImageCascading` 每張失敗之圖片 `$emit('error', err, { url })` 恰一次(訊息為 `can not load image`),逐張各計,網址相同者亦然;依各張失敗之先後送出,同時下載多張(`numParallel` 大於 1)者不保證與 `images` 同序。其餘照常排列。未監聽者於該次載入全部了結後輸出一行,多張時寫明張數(`… (3 images)`)。作廢之載入(更換 `images`、移除元件,見第二十二節 R-IMC-*)其後不送事件、不輸出。計入張數與了結先於 `$emit`:處理函數可能同步更換 `images` 或銷毀元件而使本次載入作廢。
- **R-IME-CARD**(晚於 2.5.127):`WImageCascading` 量測時可載入而卡片顯示時再次請求失敗者,同一張於同一次載入 `$emit('error', err, { url })` 恰一次,卡片保留;重新排列而再次請求者不再送。量測時即失敗者沒有卡片,故不重複。`images` 之內容已改變而尚未重新載入者不送(R-IMC-RELOAD)。未監聽者每張輸出一行。
- **R-IME-VIEWER**(晚於 2.5.127):`WImageViewer` 之圖片失敗者,每張於每次載入 `$emit('error', err, { url })` 一次,圖片元素照舊。單一擁有者 `src/js/emitImageError.mjs`(訊息 `can not load image`、未監聽時輸出一行),`WImageCascading` 之卡片與 `WSegmentsVertical` 亦經此函數。
- **R-IME-SEGMENTS**(晚於 2.5.127):CSS 背景圖沒有載入事件,`WSegmentsVertical` 於 `segmentBackgroundType` 為 `'image'` 時,對目前使用之網址各以 `Image` 載入一次而得知失敗;同一網址供數個區塊使用者只送一次,仍在使用者不重複偵測,不再使用者解除,其後再用到視為另一次載入。空字串、非字串與取圖函數拋錯之項目略過。畫面不變。
- **R-IME-LISTEN**(晚於 2.5.127):是否已監聽一律經 `src/js/hasListener.mjs`,`.once`、`.capture`、`.passive` 及其組合皆視為已監聽;以 `.once` 監聽而已觸發過者仍視為已監聽,不改為輸出。元件與 `src/js` 不直接讀 `$listeners` 之事件。站點:`rg -n "hasListener\(vo, " src`(`WExplorer`、`WImageCascading`、`WImageLazy`、`emitImageError` 各一處,另 `hasListener` 自身之說明)。

### 27.3 規則 → 測試

皆在 `unit-imageError`(圖片由測試內之本機服務回應,等待以假時鐘推進;測試頁 `test/tools/unit-entry-imageError.mjs`)。

| 規則 | 測試 |
|---|---|
| R-IME-LAZY、R-IME-CONSOLE | 「一直無法載入(R-IME-LAZY)」:`numRetryMax` 為 0、1、3 而有監聽,0、1 而未監聽;回應成功而內容不是圖片;給 slot |
| R-IME-RELOAD | 「改變url(R-IME-RELOAD)」:失敗後換成可載入者、另一個失敗者、空字串;等待重試期間換成失敗者(以請求次數計)、可載入者、空字串 |
| R-IME-KEEP | 「可載入者之行為不變(R-IME-KEEP)」 |
| R-IME-GONE | 「移除與於處理函數內操作(R-IME-GONE)」:以 `v-if` 移除與 `$destroy()` 各一 |
| R-IME-CASCADING、R-IME-CONSOLE | 「載入失敗之通知(R-IME-CASCADING)」「作廢之載入與於處理函數內操作(R-IME-CASCADING)」:後者含載入中換圖之當下即作廢、多張同時失敗而於第一次處理函數內換圖或移除、父層重繪而內容相同者不作廢 |
| R-IME-CARD、R-IME-VIEWER、R-IME-SEGMENTS | 同名之各 `describe`:有、無監聽,換圖後再換回,下載期間換圖或移除,於處理函數內移除,全部可載入者無輸出 |
| R-IME-LISTEN | 「以事件修飾監聽(R-IME-LISTEN)」(4 個元件 × 5 種修飾)、`unit-hasListener`(含掃描原始碼之守門案)、`e2e-explorerError` |

- 有效性證明(2026-12-29 im1912 實測;`W_SRC_DIR` 可指向改前或變異副本之 `src`):52 案對改前之 `src` 為 9 綠(可載入者與移除後不再動作者,行為本就不變)43 紅;各項規則逐一改回共 18 處皆轉紅;機械變異 76/76 殺死。

### 27.4 已知限制(文件化)

- 27.1 所列「不能」者僅餘點開之檢視器(`wsemi` 之 `domShowImages`,回饋 #97)。
- `WSegmentsVertical` 之偵測另起一次圖片載入:伺服器禁止快取者,背景圖之網址會多請求一次。
- `WImageLazy` 用盡後只有改變 `url` 才重新載入;要以同一網址再試者,由父元件改變 `:key` 重建元件。
- `WImageCascading` 未監聽 `error` 時,載入途中即更換 `images` 或移除元件者,其前已失敗之圖片亦不輸出。
