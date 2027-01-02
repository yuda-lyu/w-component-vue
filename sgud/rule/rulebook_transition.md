# 規則帳本(過場狀態)

本檔自 `rulebook.md` 分出(2026-12-19 只搬移,節號與標題不變);索引與本檔之用途見 `rulebook.md`。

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
- **R-S9(掛載時直接到位;晚於 2.5.130)** 掛載時即為開啟、作用中或收合者,不得一部分直接到位而另一部分過場。須量得尺寸才能定位之元素,掛載階段內停用過場(資料 `noTrans` 初始為 `true`),於第一次尺寸事件處理後呼叫 `src/js/endMountTrans.mjs`(單一擁有者)結束:兩次 `requestAnimationFrame` 後才解除,解除前先讀一次版面(兩次之間之改變已套用而尚未繪製,不先讀則自舊值過場)。掛載當下即有尺寸者須於第一次繪製之前先定位,使第一個可見幀即在其位置(`WPanelAvatar`、`WPanelBulge` 於 `mounted` 先量一次,以有預設值之取值函數讀 `$refs`:初始渲染拋錯者沒有該元素;`WListHorizontal` 由作用項之監看定位);隱藏中掛載者於顯示後之第一次尺寸事件定位,其前之幀為未定位者,不過場。其後之改變照常過場。整體一致過場者(`WDialog`、`WConfirm` 之遮罩與面板,`WPopup`、`WTooltip` 等浮層之整體淡入,圖片載入後之淡入)屬設計,不在此限。站點(盤點 `rg -n "endMountTrans\(" src`:呼叫處 4,另 1 為函數本身):

| 組件 | 直接到位者 |
|---|---|
| `WDrawer` | 撐開區、抽屜本體、半透明層、投影、分隔線(結束時點與 `state` 見 `rulebook_components.md` R-DA-6) |
| `WListHorizontal` | 作用項目之底線;掛載時無項目者,至第一次有項目時 |
| `WPanelAvatar` | 依頭像尺寸所留之空間(內容區之上緣、標題左側) |
| `WPanelBulge` | 依標題區高度上移之內容區 |
| `WTree`(不經 `endMountTrans`) | 第一次依 `defaultDisplayLevel` 收合之顯隱圖標:節點先以展開繪製而後收合,故於第一次收合時改變圖標之 `key` 使其重建;其後更換資料者沿用既有圖標(重建會失去焦點),照常轉動 |

- **R-S6(buildPopper 契約;2026-11-01 cv37 修訂,來源 Gitea #37)** `state` 由 `buildPopper` 擁有(值之歸屬,非向下相容補丁),呼叫端宣告與否皆可運作:
  - 初值與每次變更皆由 `buildPopper` 決定:建構時即為 `hidden`,之後只經過場追蹤器之 `setState`(`opening`、`opened`、`hidden`,語彙與時機同 R-S1～R-S3,不變)。
  - 取值:回傳物件之 `ev.getState()`。變更訊號:`'state'` 事件,`ev.on('state', (s)=>{})` 與 `vo.$emit('state', s)` 雙發(同 `placement-change`、`resize`、`show`、`hide` 之慣例);建構時之初值不發、同值不重複發;`ev.on` 之監聽器拋錯由 `buildPopper` 攔下並 `console.error`,不得中斷過場追蹤器(`ev` 為 eventemitter3,監聽器拋錯會外拋,而 `setState` 在追蹤器 `begin`/`settle` 內呼叫,外拋會使 `state` 停在過渡態且後備計時器不排程)。晚於 2.5.129 起六種事件皆同,回傳之 Promise 被拒絕者亦然(規則帳本二十六 R-CTL-LISTEN)。
  - `vo` 已宣告 `state`(`haskey(vo, 'state')`)時,建構時與每次變更同步寫入 `vo.state` 供其樣板綁定(建構時校正宣告為 `undefined` 或非語彙值者為 `hidden`);未宣告時略過寫入、不拋錯、不新增該鍵。寫入為單向輸出,以 `getState()` 為準(外部改寫 `vo.state` 不影響之,下次變更時被覆寫)。
  - `_keys`(必填鍵)不含 `state`;其餘 11 鍵(`mode`、`mmkey`、`keyShow` 所指鍵、`triggerWidth`、`placement`、`placementDistX`、`placementDistY`、`transitionTime`、`isolated`、`editable`、`contentStyle`)缺少時仍拋 `invalid vo.<key>`。
  - 使用者:`WTooltip`(本套件唯一;仍宣告 `state` 供樣板 `:state` 綁定至 `.WPopperFix`);下游 w-vditor-vue 1.0.24 同(宣告 `state: 'hidden'` 並綁定,行為不變)。
  - **不採「由 `buildPopper` 直接於 `.WPopperFix` 設 `state` 屬性」(建議 4)**:①`buildPopper` 對 DOM 只讀,對外輸出一律寫入 `vo` 之資料(`contentStyle`、`triggerWidth`、`state`),由呼叫端樣板綁定,直接 `setAttribute` 會破壞此邊界;②`.WPopperFix` 為呼叫端樣板擁有之節點(class、style、`v-show`、指令),`buildPopper` 僅持有取節點之函數、無法得知節點是否被重建(`<Teleport>` 重新掛載、熱更新、呼叫端 `v-if`),重建後屬性靜默消失而樣板綁定則每次建立皆會套用;③`funGetDivContent` 可回 `null`(`buildPopper` 全程以 `isEle` 守門),不保證建構時節點已存在,初值須另在節點出現時補寫;④與呼叫端既有 `:state` 綁定並存即雙寫入者,且同步 `setAttribute` 早於 Vue 渲染一個 tick,改變 `.WPopperFix[state]` 之時機(R-S1 要求不變)。

### 3.3 規則 → 測試

| 規則 | 測試檔 | 案例 |
|---|---|---|
| R-S3(追蹤器) | `test/unit-createTransitionState.test.mjs`(真瀏覽器頁內合成元素) | 事件為主且先過渡態後終態、事件被攔時逾時後備、無過場時逾時、後備時仍有過場則等其結束、子孫過場不計、`display:none` 取消亦落定、`stop`/重複 `begin` 作廢、`hold`/`release`、已離開 DOM 之占位視為釋放、`destroy` 後不寫入、設定檢查 |
| R-S6(buildPopper 契約) | `test/unit-buildPopper.test.mjs`(真瀏覽器頁內以普通物件模擬 `vo`、真 DOM 與真 popper.js;入口 `test/tools/e2e-entry-buildPopper.mjs`) | 未宣告 `state` 不拋錯且不新增該鍵、宣告為 `undefined`/非語彙值/`hidden` 時建構後為 `hidden`、回傳物件原有函數鍵不減並新增 `getState`、建構時不發訊號、開啟與關閉依序 `opening`/`opened`/`hidden`(`ev.on` 與 `vo.$emit` 各一次,訊號當下 `getState()` 已為新值,宣告與否皆然)、`opening` 時內層內容尚在過場而 `opened` 時已到終值、開→關→再開各發一次、已宣告時 `vo.state` 寫入序列、外部改寫 `vo.state` 不影響 `getState`、開啟中即關閉為 `opening`/`hidden` 且其後不出現 `opened`、監聽器拋錯不中斷追蹤且錯誤以 `console.error` 呈現、其餘 11 個必填鍵缺少時仍拋 `invalid vo.<key>` |
| R-S1、R-S2、R-S3(組件) | `test/e2e-transitionState.test.mjs` | WDialog 開啟/最大化/還原/關閉(不經 hiding)/初始即顯示/事件被攔/CPU 降速 20 倍;浮層(WTextSelect、WPopup、WTooltip〔`transitionTime=800`〕)開啟與關閉、事件被攔、開啟中即關閉(WPopup〔`transitionTime=5000`〕);WListExpandItem 展開收合、初始 `active`、事件被攔;WGroupTags、WGroupDragdrop 初始 `idle`、末端新增、刪除中間、換序、假時鐘下進場計時器結束即落定(證 `hold` 接線)、事件被攔 |

- 斷言口徑(皆為建議書〈驗證建議〉之翻譯):①state 序列(過渡態出現、順序正確、關閉無 hiding);②過渡態期間箱體仍在變動(確有過場可等,避免空過);③終態**出現當下**之箱體即為終值,且其後每一幀箱體不變(終態後以 700ms 觀察窗,屬否定斷言);④事件未觸發(以 window 捕獲階段攔下 `transitionend`/`transitioncancel`)時仍落定。
- 分辨力驗證用之來源切換:`W_SRC_DIR`(unit-createTransitionState、unit-buildPopper、e2e-transitionState 改由該資料夾之 src 打包,預設工作區 `src`;測試入口以 `@src/` 引用,別名由 `test/tools/e2e-setup.mjs` 之 `bundleEntry(name, entry, { srcDir })` 提供)。
- 有效性證明(2026-10-31 cv29 實測):修前(HEAD 之 src;當時測試為 43 案之版本,之後僅加 2 案)0 綠、31 紅(單元測試因缺 `createTransitionState` 而 `before all` 失敗計 1,e2e 30 案全紅);變異 M1～M17 各至少 1 案轉紅(M1 移除逾時後備 9、M2 提早設終態 34、M3 事件到達不查進行中之過場 4、M4 後備不查進行中之過場 2、M5 不限定自身事件 1、M6 `hold` 無作用 3、M7 無 `resizing` 3、M8 浮層不經 `opening` 6、M9 無 `moving` 12、M10 展開終態寫錯 2、M11 無 `collapsing` 2、M12 WDialog 不經 `opening` 5、M13 不監聽 `transitioncancel` 1、M14 不剔除離開 DOM 之占位 1、M15 `changeKeys` 不容忍 null 1、M16 WDialog 關閉不設 `hidden` 1、M17 浮層隱藏不設 `hidden` 4)。變異腳本與副本為暫存(`./tmp/cv29/variants.mjs`,結案已清);要重做時以 `W_SRC_DIR` 指向改動過的 src 副本。未能分辨者:WDialog `mounted` 內之 `ts.attach()`(缺它時初始即顯示者由後備落定,結果同,僅慢)。
- 有效性證明(2026-11-01 cv37 實測,R-S6):`unit-buildPopper` 15 案;修前(HEAD 之 src)1 綠、14 紅(唯一綠者為「建構時不發訊號」,修前本就不發,其分辨力由 M8 證);變異 M1～M15 各至少 1 案轉紅(M1 `_keys` 加回 `state` 7、M2 建構時不寫初值 5、M3 不發 `ev.emit` 9、M4 不發 `vo.$emit` 3、M5 `getState` 恆回 `hidden` 3、M6 移除 `haskey` 守門 1、M7 移除 `ev.emit` 外層 try/catch 1、M8 恆視為有變更 4、M9 先發訊號後才更新內部值 2、M10 建構時不校正非語彙值 4、M11 無 `getState` 13、M12 `_keys` 移除 `contentStyle` 1、M13 關閉寫成 `hiding` 7、M14 終態寫成 `open` 7、M15 僅宣告 `state` 時發訊號 5)。變異腳本與副本為暫存(`./tmp/cv37/runVariants.mjs`,結案已清);要重做時以 `W_SRC_DIR` 指向改動過的 src 副本。

- R-S9:`unit-mountTrans`(`endMountTrans` 之解除時點、只結束一次、沒有 `requestAnimationFrame` 之環境;`WListHorizontal`、`WPanelAvatar`、`WPanelBulge` 逐幀取樣之掛載、隱藏中掛載、掛載後之改變,及掛載時之確切位置;`WTree` 第一次收合不轉動、其後點擊與由單一節點換成多層者照常轉動、更換資料沿用圖標),`WDrawer` 為 `e2e-drawerInitial`.

### 3.4 改動範圍 → e2e 檔對照表

| 改動範圍 | 須跑之測試檔 |
|---|---|
| `src/js/createTransitionState.mjs` | `unit-createTransitionState`、`e2e-transitionState` |
| `src/js/endMountTrans.mjs`、`WListHorizontal.vue`、`WPanelAvatar.vue`、`WPanelBulge.vue`、`WTree.vue`(顯隱圖標之 `key`) | `unit-mountTrans`(掛載時直接到位,R-S9);`endMountTrans.mjs` 另跑 `e2e-drawerInitial`,`WListHorizontal.vue` 另跑 `unit-listHorizontal` |
| `src/js/buildPopper.mjs`、`WTooltip.vue`、`WPopup.vue` | `unit-buildPopper`、`unit-buildPopperTrigger`、`e2e-transitionState`、`e2e-hover`(WButtonCircle 提示框)、`e2e-tooltipTouch`、`e2e-tooltipKeyboard`(第十一節;觸發層之 `triggerTabindex`、事件綁定、Esc、觸控、外框)、`e2e-dialogKeyboard`(`Esc` 註冊表與 WDialog 共用)、`e2e-multiPointer`(第十三節;多指標之點外側判定)、`e2e-colorSelect`、`unit-propsDeclaration`(屬性宣告) |
| `src/js/popupKeyboardFocus.mjs`、`WPopup.vue`(鍵盤開啟之焦點) | `unit-popupKeyboardFocus`、`e2e-popupKeyboardFocus`、`e2e-dialogKeyboard`(對話框焦點處理同檔)、`e2e-tooltipKeyboard`(第十二節) |
| `src/js/evKeydownActivate.mjs`、`WCheckbox.vue`、`WImageCascading.vue`、`WImageViewer.vue`、`WButtonCircle.vue`、`WShellEllipse.vue`、`WTreeIconCheckbox.vue`、`WTreeIconToggle.vue`、`WTextSuggestCore.vue`(啟動鍵與焦點輪廓) | `unit-evKeydownActivate`、`e2e-keyboardActivation`、`e2e-buttonChipKeyboard`(共用啟動鍵模組;第十二節);`WImageCascading.vue` 另跑 `e2e-imageCascading` |
| `WButtonChip.vue`(停駐點、啟動鍵、焦點輪廓、拖曳) | `e2e-buttonChipKeyboard`、`e2e-tooltipKeyboard`、`e2e-transitionState`(WGroupTags 以 WButtonChip 組成;第十二節) |
| `WGroupChipCheck.vue`、`WGroupChipRadio.vue`、`WGroupIconCheck.vue`、`WGroupIconRadio.vue`(相接排列之版面;焦點輪廓疊序 R-KB-STACK) | `e2e-buttonChipKeyboard` |
| 以 WTooltip、WPopup 為底之元件的 `triggerTabindex` 傳入(`WButtonCircle.vue`、`WButtonChip.vue`、`WTextSuggestCore.vue`)與 `WShellEllipse.vue` 之停駐點 | `e2e-tooltipKeyboard`(各組件 Tab 停駐點表與真 Tab 序)、`e2e-hover`、`e2e-tooltipTouch`(WButtonCircle 觸控) |
| `WDialog.vue` | `e2e-transitionState`、`e2e-hover`(WDialog 標題列儲存鈕)、`e2e-dialogKeyboard`(第十二節)、`e2e-dialogPressInside`(第十三節,點外側判定) |
| `WDrawer.vue` | `e2e-drawerOverlap`(第九節)、`e2e-drawerPressInside`(第十三節,點外側判定)、`e2e-drawerFadePassThrough`(第十四節)、`e2e-drawerAutoSwitch`(第二十一節,依寬度自動切換)、`e2e-drawerInitial`、`unit-drawerNoWindow`(第二十一節,掛載階段不過場) |
| `WListExpandItem.vue`、`WGroupTags.vue`、`WGroupDragdrop.vue` | `e2e-transitionState` |
| 偵測類指令(`domResize`、`domMutation`、`domStable`、`domVisible`、`createDetectDirective`) | `unit-domResize`、`unit-domMutation`、`unit-createDetectDirective`、`unit-parseDetectValue`、`e2e-domDirectives`、`e2e-hiddenMeasure`、其餘相關 `unit-*` |
| `test/tools/e2e-setup.mjs`(共用層;`openPage` 攔下非本機之 http(s) 請求並記入 `logs.external`) | `unit-openPage`、所有 `e2e-*` 與 `unit-createTransitionState`、`unit-buildPopper`、`unit-buildPopperTrigger`、`unit-popupKeyboardFocus`、`unit-workerFuncs`、`unit-timedayWeekday`、`unit-launchWiring`(啟動點改動時) |
| `WButtonCircle.vue`、`WTreeIconToggle.vue` | `e2e-hover` |
| `WExplorer.vue`(`convertItems` 之錯誤處理) | `e2e-explorerError` |
| `WExplorer.vue`(刪除、改名、移動)、`src/js/explorerItems.mjs` | `unit-explorerItems`、`e2e-explorerOperate`(第五節) |
| `WTree.vue`、`WJsonView.vue`(設定資料、勾選、過濾)、`src/js/createLatestTask.mjs`、`createTreeChecker.mjs`、`getTreeParents.mjs` | `unit-createLatestTask`、`unit-createTreeChecker`、`unit-treeData`、`e2e-treeDataOverlap`、`unit-invalidProps`(第九、二十六節) |
| 選項類元件(`WGroupChipCheck.vue`、`WGroupIconCheck.vue`、`WInputCheckbox.vue`、`WListExpand.vue`、`WGroupTags.vue`、`WGroupDragdrop.vue`)之項目與現值、`src/js/getItemText.mjs`、`uniqueKeys.mjs` | `unit-itemHelpers`、`unit-itemInputs`(第二十六節) |
| `WTextSelect.vue`、`WTextSuggest.vue`(`showPanel`)、`WTextIntCore.vue`(加減)、`src/js/domRipple.mjs`、`src/js/cssUrl.mjs`、`WSegmentsVertical.vue`(背景圖)、`WColorSelect.vue`(確認後之焦點)、`WColorPickHue.vue`、`WTextareaCore.vue`(移除) | `unit-controlBehavior`、`unit-itemHelpers`(第二十六節) |
| `WTimedayCore.vue`(日曆核心;`WTimeday`、`WTimedayRange(Core)`、`WTimeminute(Core)`、`WTimeminuteRange(Core)` 共用)、`WTimeday.vue` | `e2e-timeday`、`unit-timedayWeekday`、`e2e-timeRange` |
| `WTimedayRange(Core).vue`、`WTimeminute(Core).vue`、`WTimeminuteRange(Core).vue`(及其時分清單、外框所用之 `WTextSuggestCore.vue`、`WShellEllipse.vue`) | `e2e-timeRange` |
| `WAlert.mjs` | `e2e-alert`(含鍵盤操作) |
| `WBadge.vue` | `e2e-badge` |
| `WPanelScale.vue` | `e2e-panelScale` |
| `src/js/verifyInputValue.mjs`、`WTextCore.vue`、`WTextIntCore.vue`、`WText.vue`、`WTextInt.vue` | `unit-verifyInputValue`、`e2e-textVerify`、`unit-propsDeclaration`(`WText`、`WTextCore`)、`unit-colorSelect`、`e2e-colorSelectFlat`(選色器之數值框與色碼框) |
| `WPanelScrolly.vue`、`WPanelScrollyCore.vue` | `unit-panelScrollyDirection`、`e2e-panelScrolly`、`e2e-scrollyCoreOverlap`、`e2e-listVerticalOverlap`、`e2e-expandItemOverlap`、`e2e-hiddenMeasure`、`e2e-transitionState`(前列 `e2e-listVerticalOverlap` 起四者為使用 `WPanelScrolly` 之元件回歸;第十五節)、`unit-propsDeclaration`(屬性宣告) |
| `src/AppZoneWPanelScrolly.vue` | `e2e-panelScrolly`、`unit-exampleNames` |
| `WPanelDivideMulti.vue`、`src/js/panelDivideLayout.mjs`(及其工具列所用之 `WTextSelect.vue`、`WTextSuggestCore.vue`) | `unit-panelDivideLayout`、`e2e-panelDivideMulti`、`e2e-panelDivideMultiUi`、`e2e-panelDivideMultiState`、`e2e-panelDivideMultiOverlay`(第十八節) |
| `src/js/supportsOverflowClip.mjs` | `unit-panelScrollyDirection`、`e2e-panelDivideMultiOverlay` |
| `WDialog.vue`、`WConfirm.vue`、`WDrawer.vue`(`afloatByFix`)置於 `WPanelDivideMulti` 格內 | `e2e-panelDivideMultiOverlay` |
| `WLevelGrade.vue` | `e2e-levelGrade`(第十九節) |
| `WColorSelect.vue`、`src/js/colorSelectColors.mjs` | `unit-colorSelect`(含改前版 DOM 夾具)、`unit-colorSelectFlat`、`unit-colorSelectColors`、`e2e-colorSelect`、`e2e-colorSelectFlat`(標準圖 `test/pics/color-select/`)、`e2e-colorExamples`、`unit-propsDeclaration`、`e2e-tooltipKeyboard`(停點)(第二十節) |
| `WColorSelectFlatCore.vue`、`src/js/colorSelectLayout.mjs` | `unit-colorSelectLayout`、`unit-colorSelectFlat`、`e2e-colorSelectFlat`、`e2e-colorExamples`、`unit-componentRegistry`(第二十節) |
| `src/js/colorSelectValue.mjs` | `unit-colorSelectValue`、`unit-colorSelect`(數值之換算)、`unit-colorSelectInput`、`unit-colorSelectFlat`、`e2e-colorSelect`、`e2e-colorSelectFlat` |
| `src/js/trackPress.mjs`(按住期間之追蹤;`WColorSelect`、`WColorSelectFlatCore` 取用) | `unit-trackPress`、`unit-colorSelect`(確認鈕之兩版面各案、選擇區之多指操作)、`e2e-colorSelect`(拖曳途中另有手指觸碰) |
| `src/js/touchDeep.mjs`(`WListHorizontal` 監看項目內容) | `unit-touchDeep`、`unit-listHorizontal` |
| `src/js/getColorVar.mjs`(`WTooltip`、`WPanelScrollyCore` 取用) | `unit-getColorVar`、`e2e-tooltipKeyboard`、`unit-panelScrollyDirection`、`unit-groupChipScroll` |
| `src/js/numOr.mjs`(`numOr`、`lenOr`) | `unit-numOr`、`unit-invalidNumber`、`unit-invalidProps`、`unit-parseSpace`、`unit-colorSelect` |
| 以屬性為來源之數值之讀取(第二十三節站點表所列之元件與 `binarySearch`、`domRipple`、`createTransitionState`) | `unit-invalidProps`(新增站點須於 `PARAMS` 加列)、`unit-invalidNumber`、`unit-createTransitionState` |
| `src/js/parseDirection.mjs`、`src/js/parseSpace.mjs` | `unit-parseSpace`、`unit-invalidProps`(`WExplorer` 之高度) |
| `WImageCascading.vue`(載入與排列) | `e2e-imageCascading`(第二十二節)、`unit-imageError`(第二十七節) |
| `WImageLazy.vue` | `unit-imageError`(第二十七節)、`unit-invalidProps` |
| `WImageViewer.vue`、`WSegmentsVertical.vue`(圖片無法載入)、`src/js/emitImageError.mjs` | `unit-imageError`(第二十七節);`WImageViewer.vue` 另跑 `e2e-keyboardActivation`,`WSegmentsVertical.vue` 另跑 `unit-invalidNumber` |
| `src/js/hasListener.mjs` | `unit-hasListener`、`unit-imageError`、`e2e-explorerError` |
| `src/AppZone*.vue`、`toolg/gExtractHtml.mjs` | `unit-exampleNames`(第一節 R-B6、R-B7)、`unit-buildScripts` |
| `WListCheck.vue`、`WListRadio.vue`、`src/js/createEqualIndex.mjs` | `e2e-listCheckQuery`(第二十二節)、`unit-createEqualIndex`、`unit-itemInputs`(第二十六節) |
| `WPickSurface.vue` | `e2e-multiPointer`(第二十四節)、`unit-invalidNumber`、`e2e-colorSelect`、`e2e-colorSelectFlat` |
| `WGroupChipScrollCore.vue`、`WTextSelect.vue`、`WTextSuggest.vue`、`WImageCascading.vue` 之尺寸事件處理 | `e2e-resizeRace`(第二十五節)、`unit-groupChipScroll`、`e2e-groupChipScroll`、`e2e-imageCascading` |
| `src/js/recheckResize.mjs` 與其呼叫處(`WBadge.vue`、`WColorSelect.vue`、`WDialog.vue`、`WListExpand.vue`、`WListExpandItem.vue`、`WListHorizontal.vue`、`WListVertical.vue`、`WPanelScale.vue`、`WPanelScrollyCore.vue`、`WSlider.vue`、`WTextareaCore.vue`、`buildPopper.mjs`) | `unit-recheckResize`、`e2e-resizeRace`(第二十五節),與各元件於本表其他列所列者 |
| `WListVertical.vue`、`WTextSuggestCore.vue`(點擊事件之序號) | `e2e-listClickIndex`(第二十二節) |
| 以 `editable` 判定可否編輯之元件 | `unit-editableFalsy`(第二十六節 R-CTL-EDITABLE) |
| `test/tools/holdTransition.mjs`(把頁面停在過場途中) | `e2e-drawerFadePassThrough`、`e2e-transitionState` |
| `WProgressBar.vue`、`WProgressCircle.vue`、`WSlider.vue`、`WColorPickAlpha.vue`、`WPickSurface.vue`、`WPanelDivideHorizontal.vue`、`WPanelDivideVertical.vue`、兩個 `Triple`、`WSegmentsVertical.vue` | `unit-invalidNumber`(含改前版有效值夾具;分割面板四檔與 `WSegmentsVertical` 無其他測試)(第二十節) |
| `WListHorizontal.vue` | `unit-listHorizontal`(第二十節) |
| `WColorSelectPanel.vue`、`WColorSelectPanelHsva.vue`、`WColorSelectPanelBlock.vue`、`WColorSelectInput.vue`、`WColorPick*.vue`(選色器內部元件;`WColorPickAlpha.vue` 之無效值另列上一列) | `unit-colorSelect`、`unit-colorSelectInput`(`WColorSelectInput` 單獨使用)、`e2e-colorSelect`、`e2e-colorPickHsvEmit`(`WColorPickHsv.vue`、`WColorSelectPanelHsva.vue` 之送出時點與次數) |
| `src/AppZoneWColorSelect.vue`、`src/AppZoneWTooltip.vue`、`src/AppZoneWPopup.vue` | `e2e-colorExamples`、`unit-exampleNames` |
| `src/AppZoneWPanelDivideMulti.vue` | `unit-exampleNames` |
| `src/AppZoneWDrawer.vue`、`src/AppZoneWImageLazy.vue` | `unit-exampleNames` |
| `src/js/isPropUnchanged.mjs`(尚無元件呼叫,無須跑 e2e) | `unit-isPropUnchanged` |
| `src/js/cvCellText.mjs`、`pickRowsByKeys.mjs`、`autoComparator.mjs`、`filterRowsByAll.mjs`、`getRowValue.mjs`、`createCallErrorOnce.mjs`(尚無元件呼叫,無須跑 e2e) | 各自同名之 `unit-cvCellText`、`unit-pickRowsByKeys`、`unit-autoComparator`、`unit-filterRowsByAll`(`getRowValue.mjs`、`createCallErrorOnce.mjs` 為 `unit-pickRowsByKeys` 與 `unit-filterRowsByAll` 兩檔,`createCallErrorOnce.mjs` 另有 `unit-createCallErrorOnce`) |

### 3.5 已知限制(文件化)

- 建議書範圍外、含 `transition: all 0.3s` 且於屬性改變時改變版面之組件(`WPanelAvatar`、`WPanelBulge`、`WGroupBaggage` 等)**未盤點,未提供 `state`**;`WDrawer` 之實作未收斂至 `createTransitionState`。
- WGroupTags/WGroupDragdrop 之 `moving` 為保守語意:末端新增時他項雖不動,仍至進場完成(約 0.5s)才 `idle`。
- 拖放(`v-domdragdrop`)換序之 e2e 以頁面按鈕改 `value` 代替真拖放(拖放最終亦經 `input` 事件改 `value`,走同一條 `changeKeys` 路徑);真拖放未另行驗證。
- 逾時後備之 `marginMs=300`、`capMs=3000` 為經驗值(比照 `WDrawer` 之 `sec+1000`、3000ms),未依機器效能調整。
