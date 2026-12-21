# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.

2026-12-13 以前之紀錄(2026-10-14～2026-12-13 各日期節,含 2026-11-22 節自自動記憶提取之舊教訓)已於 2026-12-19 原文抽出至 `sgud/exp/experience_20261219.md`(順序不變);需要時調閱。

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
- **遮蔽之副作用要補發(重複執行才現形)**:首次渲染「初始 200 但內容不可捲動」時,修前靠被遮蔽之自發發出(`0`)使父層同步為 0;遮蔽後若套用未改變實際捲動值(夾限後仍為 0)就沒有任何事件告知父層,父層停在 200。真實時序案前 5 輪全綠(遲到之尺寸偵測剛好補上),第 6 輪才紅——**含時序之案單次綠不代表穩,交付前須重複執行**。修法:被遮蔽過、套用未改變捲動值且與給定值不同時,清除待套用值時補發 1 次目前值(`clearScrollTopWait`,今併為 `clearScrollWait`);無遮蔽(非首次渲染)不補發,事件與修前相同(補發條件各以案釘住)。以事件時序(`u:`、`r:` 合併時序)辨識補發:尺寸偵測之發出緊接其 `resize` 事件,補發則否。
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

## 2026-12-21 WPanelScrolly 水平與兩向捲軸(cv1418a,Gitea #374、#375 第一階段,規則帳本十五)

- **headless shell 預設帶 `--hide-scrollbars`**:原生捲軸寬量得 0,依捲軸寬判「覆蓋式捲軸」之元件靜默走手機分支,自訂捲軸被裁在面板外而測試照樣可能全綠。量捲軸之案以 `launchBrowser({ showScrollbars: true })` 移除該旗標,並先斷言量得之寬高大於 0。
- **水平內容寬**:以 `width: max-content` 量;面板根元素在 flex 容器內須 `min-width: 0`,否則被內容撐寬、永遠不溢出。
- **`scrollbar-width: thin` 會使 `::-webkit-scrollbar` 樣式失效**(Chromium);原生捲軸式之自訂細捲軸,thumb 之前有箭鈕區,以座標拖曳須自其下方起(本機實測距頂 20 px 可拖,10 px 拖不動)。
- **面板自掛載起即零尺寸者量不到原生捲軸寬**(`v-domresize` 不回報,維持預設值):測零寬高須先以正常尺寸掛載再縮小。
- **`afterEach` 內之記錄斷言一失敗即中止整個套件**:修前版之紅測會只跑到第一個紅案,須以 `--grep … --invert` 排除該案另跑,兩次合計。

## 2026-12-21 自訂捲軸 Tab 停點與外層裁切殼被捲動(cv1428,Gitea #380,規則帳本 R-SCR-BAR-TAB、R-SCR-OUTER-CLIP、15.5)

- **`tabindex="-1"` 只擋 Tab 一條路**:`.focus()`、`scrollIntoView`(預設、`start`、`center`)、網址錨點仍會逐層捲動所有捲動容器,`overflow:hidden` 之外層也是捲動容器。要根除須使外層不成為捲動容器(`overflow:clip`)。先量路徑全集(Tab、Shift+Tab、`.focus()`、各種對齊之 `scrollIntoView`、錨點、鍵盤、滾輪、選取拖曳、滑鼠按捲軸、元件方法)再選手法;只加 `tabindex` 時覆蓋式捲軸之 `.focus()` 仍位移 8px。
- **`overflow:clip` 不是一換即可**:`hidden` 另使元素成為區塊格式化脈絡(避讓浮動、不與子元素邊距合併),`clip` 不會;須加 `display:flow-root`,並以「左側有浮動元素」之案量版面矩形與 `hidden` 逐一相同。
- **Vue 2 之 `:style` 字串會被解析為物件,同屬性之重複宣告後者覆蓋前者**(`overflow:hidden; overflow:clip` 不能當 CSS 後備);退回只能以 JS 偵測(`CSS.supports('overflow','clip')`)。測試以替身把 `CSS.supports` 改為假、非函式、整個刪除 `window.CSS` 三種驗退回;`delete window.CSS.supports` 之後無法還原,須先存原函式。
- **Chrome 序列化 `style` 屬性之宣告次序隨套用路徑而異**(首次渲染依樣式字串之次序,切換 `direction` 之更新依既有物件之次序,實測同一元素兩種次序):斷言樣式字串須比宣告集合(排序後相接),不比原字串。
- **聚焦「僅部分可見」之元素,Chrome 不一定把它整個捲入**(`xy` 末項實測只露出左緣約 38px;同內容之原生 `overflow:auto` 純 div 相同,修前修後之位置亦相同)。「聚焦後捲入可見」之斷言以同內容、同可視尺寸之原生純 div 之聚焦捲動位置為對照,不假設整個可見;對照組之尺寸取殼之 `offsetWidth`／`offsetHeight`,原生捲軸寬 15 時其可視區才與殼相同。
- **探針之 Tab 路徑須設上限且涵蓋到 `.sb`**:內容項數多者先在項上耗盡按鍵,修前之 Tab 欄被低估(結構相同);要看 `.sb` 是否為停點,取內容項少之組態。
