# 現況之歷次紀錄

本檔為自 `state.md` 原文移出之歷次驗證紀錄與變更紀錄(2026-12-19,順序不變、時態不改,所述狀態為各輪當時者);現況見 `state.md`。

## 歷次驗證紀錄

- 前次驗證:範例名稱更正一輪(11 頁範例之屬性名與檔名、4 頁範例補給屬性、R-B7 守門;晚於 2.5.128;規則帳本一 R-B7):2026-12-31 全套 `npm test` 2,765 案通過、0 失敗(20:18 起,41 分),其後 `src` 與測試未再改動;1,439 頁範例新舊比對:11 頁改名、5 頁內容改變,其餘逐位元組相同;標準圖 0 張改變.
- 前次驗證:cv1949 一輪(外審兩件 8 條、圖片失敗通知之收斂、表格取值函數、示範頁;晚於 2.5.127;規則帳本二十六、二十七):2026-12-31 全套 `npm test` 2,763 案通過、0 失敗(06:25 起,41 分),其後 `src` 與測試未再改動;同日 `w-playwright` 升為 1.0.22 後再跑一次全套,2,763 案通過、0 失敗(07:15 起,40 分);機械變異(該輪改動之行):表格三函數與 `createCallErrorOnce` 75 項殺死 73、其餘 2 項為等價;`WImageCascading` 69 項殺死 66、其餘 3 項為等價;`WSegmentsVertical` 48 項全部殺死;其餘元件與純函數 238 項殺死 232、其餘 6 項為等價;標準圖 0 張改變.
- 前次驗證:im1912 一輪(圖片無法載入之 `error` 事件與 slot,Gitea #433;晚於 2.5.126;規則帳本二十七):2026-12-29 全套 `npm test` 2,666 案通過、0 失敗(18:31 起,39 分),其後 `src` 與測試未再改動;機械變異 76/76 殺死(兩個被改之元件);標準圖 0 張改變.
- 前次驗證:cv1878 一輪(外審兩件 15 條與排程 1296、1346、993、1746;晚於 2.5.125;規則帳本九 R-LW-ONE、R-LW-FAIL、R-LW-GONE,十 R-TF-*,二十六):2026-12-29 全套 `npm test` 2,614 案通過、0 失敗(15:18 起,39 分),其後 `src` 與測試未再改動;同日 `w-playwright` 升為 1.0.21 後再跑一次全套,2,614 案通過、0 失敗(16:12 起,40 分);標準圖 0 張改變.
- 前次驗證:2026-12-28 彈窗於顯示中被移除之清理與 `funHide` 之回報(R-OUT-4、R-OUT-5;晚於 2.5.124),連同相依升版(wsemi 1.9.129、w-package-tools 1.1.45、w-playwright 1.0.19、w-screenctl 1.0.111;兩支背景程式檔重建):全套 `npm test` 2,428 案通過、0 失敗(12-28 12:40 起,36 分).
- 前次驗證:2026-12-28 cv1672(內容相同之項目一併勾選與取消、移除 `WPanelScrolly.viewHeightMax`、`WColorPickHsv` 改由監看與方法送出、`WColorSelect` 色塊換算、兩處測試缺口;外審後另加:色彩元件之顏色參數不可辨識時以預設顯示而不送出、`keyPickForObjItem` 所指之值可為陣列、色名;乙類 191 個數值屬性量測後列為已知限制;晚於 2.5.123;規則帳本二十、二十二、二十三):全套 `npm test` 2,418 通過、0 失敗,標準圖 0 張改變;機械變異 36/36 殺死(`colorSelectValue.mjs`、`WColorSelect.vue` 之改動)。共用之等待程式 `test/tools/settlePage.mjs` 增加「`WDynamicList` 已量得各列之高」之條件,使負載高時不再取到量測前之畫面.
- 更前一次:2026-12-27 相依升版(wsemi 1.9.128、w-package-tools 1.1.43、w-playwright 1.0.18、w-screenctl 1.0.110;兩支背景程式檔重建,111 → 78 KB、95 → 62 KB;`e2e-imageCascading` 改由本機伺服器供圖):整套 2,344 通過、0 失敗(Chromium 161),標準圖無差異.
- 前一次驗證:2026-12-27 cv1648b(分區版面之矮視窗、清單字串項目之過濾與 `kitem`、`WSlider` 放開定值、拖曳途中轉為不可編輯、彈窗之多指與不重送關閉、甲類數值屬性 276 個全數套用;晚於 2.5.121;規則帳本十三、二十、二十二～二十五)——全套 `npm test`(`quiet-run --lock`)**2344 passing／0 failing**,其後 `src`、`test`、`package.json` 未動(386 檔雜湊相同);有效值之輸出與改前逐一比對,不同者只有 `WJsonView` 之列號寬;標準圖只有 `color-select-flat-light-5-narrow` 依授權重產,其餘 0 張改變;機械變異未做.
- 主控驗收(2026-12-27 09:42):全部 src 差異逐段讀過;外部審查所附 14 支重現程式中採納者皆已得應有結果;重產之標準圖 1 張審過合格.
- 前一次驗證:2026-12-27 cv1648(直式選色器之矮視窗、`WImageCascading` 換圖、清單過濾後之點選、屬性之無效數值全面盤點、`WDrawer` 與四個元件之尺寸事件、`WPickSurface` 放開定值、彈窗之多指按下記錄;晚於 2.5.121;規則帳本二十二～二十五)——全套 `npm test`(`quiet-run --lock`)2114 passing／3 failing,3 案皆在 `unit-colorSelectFlat`,為測試之量測對象未隨版面結構調整,改正後該檔單獨 24 passing／0 failing;其後 `src` 未動,只改 5 支測試檔(`unit-colorSelectFlat`、`unit-colorSelectInput`、`unit-parseSpace`、`e2e-multiPointer`、`e2e-drawerAutoSwitch`)並各自重跑全綠,**全套尚未以定稿之測試再跑一次**;變異檢查只完成 `src/js` 之純函數(機械 24 項、逐點改回 5 項),元件部分未跑;標準圖 0 張改變.
- 前一次驗證:2026-12-25(`WDrawer` 依寬度自動切換,規則帳本二十一;`WColorSelectInput` 送出後之三路重建,R-CS-INPUTSYNC、R-CS-INPUTSENT)——**全套未重跑**,只跑匯入改動檔之 18 支與列舉檔案之 3 支測試檔,630 passing／0 failing;四個自動切換選項皆未開者與改前逐點比對 714 點 0 處不同;手寫變異 26 個,25 個轉紅,1 個(兩個還原來源之先後)以 1,600 組隨機操作比對證為等價;標準圖 0 張改變.
- 前一次驗證:2026-12-24 cs1523c(選色器兩種版面與深色配色、捲軸與焦點外框顏色、`WText` 之 `inputAttrs`、無效數值視同未給、`WListHorizontal` 底線、測試頁攔下外部請求;本輪另補分區版面之多指操作、改 `size`、數值框加寬與 `WColorSelectInput` 之無效值及送出未被採用;晚於 2.5.120;規則帳本二十,及 R-SCR-COLOR、R-TRG-OUTLINE)——全套 `npm test`(`quiet-run --lock`)**1821 passing／0 failing**;其後 `src` 未動,只有 `e2e-colorSelect` 之一案改寫為兩案、`unit-colorSelectInput` 之一個斷言加嚴,皆已重跑通過;新案皆已對改前 `src` 轉紅(守門與補測試空洞之案除外);改動檔 eslint 0、`readme-lint` 通過、`private-guard` CLEAN、行尾無混用;新增標準圖 15 張(`test/pics/color-select/`)待審,其他既有標準圖 0 張改變。變異:規格 16/16 被殺;改動行 1764 項只跑 240 項(首輪 232 殺、7 存活、1 逾時,存活者皆已補案或證為等價),其餘 1524 項未跑(`WColorSelect.vue`、`WColorSelectFlatCore.vue` 全部,`WColorSelectInput.vue` 210 項,`trackPress.mjs` 17 項).其後同日再補選色器收尾(`WColorSelectInput` 之 `value` 為白、灰、黑而送出未被採用時不留下被拒者之色相與飽和度;放開事件遺失後由同型指標之下一次按下恢復;README 之改前行為更正):**全套未重跑**,只跑載入改動檔之 11 支測試檔,403 passing／0 failing(`e2e-colorSelectFlat` 首次於機器高負載時有一案逾時,重跑全過);新案皆已對改前 `src` 轉紅,手寫變異 16/16 被殺;標準圖 0 張改變.
- 前一次驗證:2026-12-23 pd1491c(Gitea #396,`WPanelDivideMulti` 收尾〔放不下尺寸限制時不跳動、`resize` 之前次尺寸、`setLayout` 無效值與事件中再改佈局、疊在一起之分隔條拖得回來〕;晚於 2.5.119;規則帳本十八)——全套 `npm test`(`quiet-run --lock`)**1351 passing／0 failing**;四個 e2e 檔 132 案中 22 案、單元 26 案中 10 案對上一輪交付版為紅;隨機對拍已發布版 200 組 2715 項,差異皆對到 README〈Breaking changes〉;`mutcheck` 元件 485 項全部跑完,被殺 468、等價 17;佈局模組 89 項,被殺 84、等價 5;改動檔 eslint 0、`readme-lint` 通過、`private-guard` CLEAN;既有標準圖 0 張改變.報告 主控任務紀錄之 `pd1491c-修正報告.md`
- 前一次驗證:2026-12-22 cv1460 與主控修正(六個組件之 e2e,並修正其發現之 4 項缺陷:時間選擇之時分超界、`minuteInter=0`、`hourMax>23`、`mode="select"` 無項目時誤報開啟;規則帳本 `rulebook_components.md`)——全套 `npm test` **1189 passing／0 failing**;新案於改前原始碼 7 紅.報告 主控任務紀錄之 `cv1460-修正報告.md`
- 更前一次驗證:2026-12-21 cv1428(Gitea #380,`WPanelScrollyCore` 自訂捲軸 `.sb` 不再為 Tab 停點、外層裁切殼不再被捲動;規則帳本十五 R-SCR-BAR-TAB、R-SCR-OUTER-CLIP,測試 `unit-panelScrollyDirection` 92 案)——全套 `npm test`(`quiet-run --lock`)最終樹 **1090 passing／0 failing／0 pending**(前次 1055 + 新增 35 案);`unit-panelScrollyDirection` 對修前 `src`(`W_SRC_DIR`)68 綠 24 紅(紅者為 3 個改寫之外層樣式案、17 個鍵盤與位移案、4 個樣式案,其餘 14 個新案為兩版皆綠之守門案);eslint(改動之兩檔)0;`.jsdoc` 實跑無 ERROR;`readme-lint` 通過;`mutcheck` 首輪 killed 19/19、存活 0,模板靜態屬性 `tabindex` 與樣式字串非該工具之變異點,另以 `--custom` 8 項(去 `tabindex` 2、去 `display:flow-root` 2、`clip` 改 `hidden` 2、退回分支改 `clip` 2)killed 8/8;既有標準圖 0 張改變;站點盤點(14 案 × 2 種捲軸寬 × 13 條路徑)見規則帳本 15.5,修前 6 條路徑會位移外層殼,修後 0。報告 主控任務紀錄之 `cv1428-修正報告.md`
- 再前一次驗證:2026-12-21 cv1418b(Gitea #374、#375 第二階段,`WGroupChipCheck`／`WGroupChipRadio` 不換列橫向捲動;規則帳本十六 R-GCS-*)——全套 `npm test`(`quiet-run --lock`)最終樹 **1055 passing／0 failing**(首次全套紅 1 案為既有 `e2e-panelScrolly` 拖曳之負載穩定性,修該檔 `drag` 後全綠);新案對修前 `src` 27 紅、其餘為守門案;eslint 0;`mutcheck` 分四批(首輪 killed 100/117、53/70〔`WGroupChipScrollCore.vue` 抽樣 71/184〕、30/31、15/16〔`AppZone*` 抽樣 16/64〕),存活 36 列:26 以補案轉殺、10 等價附可重跑證據;既有標準圖 0 張改變,新增 `test/pics/group-chip-scroll/` 6 張待審。報告 主控任務紀錄之 `cv1418b-修正報告.md`
- 前一輪驗證:2026-12-23 pd1491b(Gitea #396,`WPanelDivideMulti` 第二輪補修〔格子不自成堆疊環境、`all-cols` 各欄獨立、最大尺寸之限制、欄寬記憶、`resize`、移入不重算、格子不可捲走〕併 `WLevelGrade` 空值;晚於 2.5.119;規則帳本十八、十九)——全套 `npm test`(`quiet-run --lock`)**1318 passing／0 failing**;新案對上一輪交付版 e2e 107 案中 38 紅、單元 22 案中 8 紅;隨機對拍改前元件 160 組 2327 項,差異皆對到 README〈Breaking changes〉;`mutcheck` 佈局模組、`WLevelGrade` 與抽共用檔為全部改動行,元件為抽樣(數量見報告),存活皆已處置;改動檔 eslint 0、`readme-lint` 通過、`private-guard` CLEAN.報告 主控任務紀錄之 `pd1491b-修正報告.md`
- 前一輪驗證:2026-12-23 pd1491(Gitea #396,`WPanelDivideMulti` 任意列欄、工具列、固定模式與格子保留;晚於 2.5.119,未升版、未 commit、未發布;規則帳本十八 R-PD-*)——全套 `npm test`(`quiet-run --lock`)**1268 passing／0 failing**;`mutcheck` 佈局模組全量、元件抽樣 100/827,存活皆已處置;改前元件對本輪兩個 e2e 檔 45 紅、21 綠(〈既有用法〉8 案改前改後皆綠);改動檔 eslint 0、`readme-lint` 通過、`private-guard` CLEAN.報告 主控任務紀錄之 `pd1491-修正報告.md`
- 更前一次驗證:2026-12-21 cv1418a(Gitea #374、#375 第一階段,`WPanelScrolly` 捲動軸向;規則帳本十五 R-SCR-*)——全套 `npm test`(`quiet-run --lock`)最終樹 **1001 passing／0 failing**;`unit-panelScrollyDirection` 53 案對修前 `src` 45 紅、8 綠(行為不變與守門案);eslint 0;`.jsdoc` 實跑無 ERROR;`mutcheck`(抽樣 200/721)首跑 135 殺、65 存活,38 個以補案轉殺、27 個等價附佐證;既有標準圖:修前本套件無標準圖,0 張改變,新增 `test/pics/panel-scrolly/` 4 張待審。報告 主控任務紀錄之 `cv1418a-修正報告.md`
- 前一輪驗證:2026-12-20 cv362b(Gitea #362,`WDrawer` 關閉過場中兩層不攔截,浮動與非浮動;規則帳本十四 R-FADE-*;併移除 `WGroupChipCheck`／`WGroupChipRadio` 之 `close`)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 2 次皆 **946 passing／0 failing**(cv362 之 941 + 非浮動 5 案;`e2e-drawerFadePassThrough` 27 案);非浮動 4 案改前紅(cv362 之樹),cv362 之 10 案改前紅(`git HEAD` 之 `src`);eslint 0 problems;機械變異(`mutcheck`)cv362 之行 34/36 殺(1 個改正選擇器後重跑轉殺、1 個等價),本輪改動行 5 個:2 個首跑殺、3 個逾時以 `--bail` 重跑轉殺;浮動與非浮動之過場清單與固定時點之透明度、位置改前改後相同;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv362b-修正報告.md`
- 前一輪驗證:2026-12-20 cv362(Gitea #362,浮動 `WDrawer` 關閉過場中兩層仍攔截;規則帳本十四 R-FADE-*;併移除 `WGroupChipCheck`／`WGroupChipRadio` 之 `close`)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 2 次皆 **941 passing／0 failing**(918 + 新增 23 案:`e2e-drawerFadePassThrough` 22、`e2e-buttonChipKeyboard` 1);改前(`git archive HEAD` 之 `src`,`W_SRC_DIR`)`e2e-drawerFadePassThrough` 12 綠 10 紅;eslint 0 problems;機械變異(`mutcheck`,`WDrawer.vue`)34/36 殺,餘 2 個:1 個改正選擇器後重跑轉殺、1 個等價(抽屜本體之 `width` 內插);過場清單與固定時點之透明度、位置修前修後相同;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv362-修正報告.md`
- 前一輪驗證:2026-12-19 cv357(Gitea #357,浮動 `WDrawer` 抽屜內按下、遮罩放開被關閉;同型 `WDialog`;規則帳本十三 R-OUT-*;`wsemi` 升 1.9.118)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 2 次皆 **918 passing／0 failing／0 pending**(894 + 新增 24 案:`e2e-drawerPressInside` 18、`e2e-dialogPressInside` 6);改前(cv354 後之 `src`,`W_SRC_DIR`)`e2e-drawerPressInside` 8 綠 10 紅、`e2e-dialogPressInside` 2 綠 4 紅;eslint 0 problems;機械變異(`mutcheck`)22/24 殺,2 個等價(刪除 `data` 旗標宣告);既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv357-修正報告.md`
- 前一輪驗證:2026-12-19 cv354(Gitea #354,相接元件之鍵盤焦點輪廓被相鄰元件蓋住;規則帳本十二 R-KB-STACK)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 2 次皆 **894 passing／0 failing／0 pending**(888 + 新增 6 案:`e2e-buttonChipKeyboard`);`e2e-buttonChipKeyboard`(36)單跑 5 次皆 36 passing;修前(HEAD 之兩元件,`W_SRC_DIR`)32 綠 4 紅(紅者為新增之 3 個輪廓案與關閉鈕案,2 個守門案綠);eslint 0 problems;機械變異(`mutcheck`)不適用(改動僅 `<style>` 與靜態屬性,0 個變異點),以 `dist` 壓縮碼唯一錨點置換 11/11 殺;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv354-修正報告.md`
- 前一輪驗證:2026-12-19 cv1363b(cv1363 之收尾:`WButtonChip` slot 內巢狀之 `WButtonChip`／`WShellEllipse` 點擊不觸發外層、`WIcon` 之 `keyup.enter` 守衛;規則帳本十二 R-KB-CHIPSLOT、R-KB-ENTERUP)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **888 passing／0 failing／0 pending**(884 + 新增 4 案:`e2e-buttonChipKeyboard` 2、`e2e-keyboardActivation` 2);`e2e-buttonChipKeyboard`(30)、`e2e-keyboardActivation`(40)各單跑 5 次全綠;修前(本輪開工時之工作樹)上列 2 檔 66 綠 4 紅(紅者即 4 個新案);eslint 0 problems;機械變異 `[mutcheck] killed 7/8 survived 1`(補事件引數斷言後重跑殺 1/1),`.vue` 之 `selControl`、根元素 class 與 `WIcon` 守衛以 `dist` 壓縮碼唯一錨點置換 5/5 殺;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv1363b-修正報告.md`
- 前一輪驗證:2026-12-19 cv1363(`editable` 為 false 之停駐點統一與 `keyup.enter` 守衛;規則帳本十二)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **884 passing／0 failing／0 pending**(871 + 新增 13 案:`e2e-keyboardActivation` 10、`unit-evKeydownActivate` 3);`e2e-keyboardActivation`(38)、`e2e-buttonChipKeyboard`(28)、`unit-evKeydownActivate`(10)、`e2e-hover` 各單跑 5 次全綠;eslint 0 problems;機械變異:`src/js/evKeydownActivate.mjs` 25/25 殺,`.vue` 改動點以 `dist` 壓縮碼唯一錨點置換 16/16 殺;真輸入法(Windows 沙箱微軟注音)量過確認字 `Enter` 之事件欄位;既有標準圖:本套件無標準圖,0 張改變。報告 主控任務紀錄之 `cv1363-修正報告.md`
- 前一輪驗證:2026-12-19 cv1361b(鍵盤可及性補齊 cv1361 之收尾;規則帳本十二 12.4)——全套 `npm test`(`quiet-run --lock`)最終樹連跑 3 次皆 **871 passing／0 failing／0 pending**(改前基線 750 + 新增 121 案:`e2e-dialogKeyboard` 79、`e2e-keyboardActivation` 28、`e2e-buttonChipKeyboard` 增 7、`unit-evKeydownActivate` 7);`e2e-dialogKeyboard` 單跑 5 次皆 79 passing;eslint 對 20 個改動與新增之程式檔 0 problems;機械變異(`mutcheck`):`buildPopper.mjs` 全部改動行 31 個殺 21、存活 10(皆等價);對話框可視範圍之改動行 `[mutcheck] killed 77/83 survived 6 timeout 0 invalid 0 base-reds 0 time 50m11s crash-only 0 lingered 0`,4 個補案後重跑殺 4/4、2 個等價,外框改後之行 28/28,不可視範圍之落點改為內容區後之改動行 6/6;cv1361 之部分:`.vue` 改動點 37 項殺 32(1 等價、1 移除重複碼、3 補案)、`evKeydownActivate.mjs` 34/34、`popupKeyboardFocus.mjs` 共用段 75/76、彈窗段 5/5、對話框段抽樣 56/295 殺 35、存活者針對性重跑 14 項殺 13(餘 1 補案);既有標準圖:本套件無標準圖,0 張改變。報告存於主控任務紀錄(`cv1361-修正報告.md`、`cv1361b-修正報告.md`)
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

## 晚於 2.5.111 之變更(2026-12-19 cv1363,排程第 1363 項)

- `src/js/evKeydownActivate.mjs`:`isPlainKey` 增 `keyCode 229`;新增 `evKeyupEnter(ev, fun, {anyTarget})`(具名匯出)。
- 元件:`WCheckbox`、`WButtonCircle`、`WTreeIconCheckbox`、`WTreeIconToggle`、`WButtonChip`(可點層、關閉鈕)於 `editable` 為 false 時不帶 `tabindex`;`WButtonCircle`、`WShellEllipse`、`WTreeIconCheckbox`、`WTreeIconToggle`、`WImageViewer`、`WTextSuggestCore` 之 `keyup.enter` 經 `evKeyupEnter`;`WButtonChip` 之 `selControl` 增本套件四種控制項之 class。
- 使用端可觀察之改變:`README.md` 〈Breaking changes〉二條。
- 測試:`e2e-keyboardActivation`、`e2e-buttonChipKeyboard`、`unit-evKeydownActivate` 增修,測試頁 `e2e-entry-keyboardActivation.mjs`、`e2e-entry-keyboardFocus.mjs` 增情境。
- `package.json`、`script.txt`、`toolg/`、`docs/`、`dist/` 無改動;本套件無標準圖。

## 晚於 2.5.110 之變更(2026-12-18 cv1361,排程第 1361、1362 項)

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
