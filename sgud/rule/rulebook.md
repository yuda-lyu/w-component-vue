# 規則帳本

本檔為套件設計與開發階段之規則帳本,為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.

2026-12-19 起依類型分檔(只搬移,節號與標題不變)。他處所引之「規則帳本第 N 節」「N.M」「R-xxx」依下表找到分檔;節以中文數字為標題,子節以阿拉伯數字編號(三之子節為 3.x、十二之子節為 12.x,餘類推)。

| 檔 | 內容 | 節號 | 規則代號 |
|---|---|---|---|
| `rulebook_build_test.md` | 建置腳本之失敗與離開碼、計時器相關測試之事件同步、測試用瀏覽器之啟動 | 一、二、四 | R-B1～R-B7、R-EXIT、R-T1～R-T6、R-PW-* |
| `rulebook_transition.md` | 有過場動畫之組件之 `state` 屬性;**3.4「改動範圍 → e2e 檔對照表」**(決定改動後須跑哪些測試檔) | 三 | R-S1～R-S8 |
| `rulebook_async.md` | `WExplorer` 轉換失敗之 `error` 事件與刪除、改名、移動之路徑範圍、重疊切換或更新以最後一次為準、耗時轉換同時最多一個、移除後不再等待;圖片無法載入之 `error` 事件與載入圖片之站點表 | 五、九、二十七 | R-EXP-*、R-LW-*、R-IME-* |
| `rulebook_data.md` | 日曆核心之日期處理、輸入框值檢測、prop 新舊值比對、表格類共用函數 | 六、七、八、十 | R-TD-*、R-IV-*、R-PU-*、R-TF-* |
| `rulebook_trigger.md` | `WTooltip`／`WPopup` 觸發層(tabindex 選項、鍵盤、Esc、觸控) | 十一 | R-TRG-* |
| `rulebook_keyboard.md` | 鍵盤可及性(停駐點、啟動鍵、焦點輪廓、彈窗與對話框焦點) | 十二 | R-KB-* |
| `rulebook_outside.md` | 浮動 `WDrawer`、`WDialog` 與彈窗(`buildPopper`)之點外側判定(以按下之處為準,多指標分別記錄)與顯示中被移除時之清理、`WDrawer` 關閉過場中之事件穿透、站點盤點、已知限制 | 十三、十四 | R-OUT-*、R-FADE-* |
| `rulebook_scroll.md` | `WPanelScrolly`／`WPanelScrollyCore` 之捲動軸向(`direction`)、水平捲軸、滾輪、`scrollToElement`、`clipPadding`、`barAt`;`WGroupChipCheck`／`WGroupChipRadio` 之不換列橫向捲動(`scrollable`、`scrollAlign`) | 十五、十六 | R-SCR-*、R-GCS-* |
| `rulebook_components.md` | `WAlert`、`WBadge`、`WPanelScale` 與三個時間組件之行為 ↔ e2e 測試檔對應;`WPanelDivideMulti` 之列欄、分隔條、格子保留、堆疊與工具列;`WLevelGrade` 之箭頭;`WColorSelect` 之兩種版面、配色、換算、停點與按鍵,無效數值視同未給、`WListHorizontal` 之底線;`WDrawer` 依寬度自動切換 | 十七、十八、十九、二十、二十一 | R-TM-*、R-SEL-EMPTY、R-PD-*、R-LG-*、R-CS-*、R-NUM-*、R-LH-*、R-DA-* |
| `rulebook_props.md` | `WImageCascading` 之載入與排列、清單元件於過濾後之索引;全套件以屬性為來源之數值之讀取方式與站點表(516 個數值屬性之分類表見下二列);`WTree.setData` 與 `WJsonView` 之列號寬;拾取面 `WPickSurface` 之定值;尺寸事件之處理(取事件所報者或當下者)與站點表 | 二十二、二十三、二十四、二十五 | R-IMC-*、R-LST-*、R-NUM-ALL、R-NUM-TIMER、R-NUM-LEN、R-NUM-ONCE、R-TREE-SETDATA、R-JSON-LINENO、R-PICK-*、R-SLD-RELEASE、R-SIZE-* |
| `rulebook_props_table_a.md` | 516 個數值屬性之分類表:甲、乙、不適用三類之定義與個數,`WBadge`～`WPanelDivideHorizontalTriple` 各屬性之預設、類別與處置 | 二十三之 23.6(前半) | — |
| `rulebook_props_table_b.md` | 516 個數值屬性之分類表續:`WPanelDivideMulti`～`WTreeIconToggle` 各屬性之預設、類別與處置(分類之定義見 `rulebook_props_table_a.md`) | 二十三之 23.6(後半) | — |
| `rulebook_items.md` | 項目之顯示文字、非陣列之現值、重複項目之 key、主鍵對照、`WTree` 還原勾選何時可送出、大清單之耗時;`showPanel`、整數上限、點擊漣漪、背景圖網址、`editable` 之判定、監聽函數之隔離 | 二十六 | R-ITM-*、R-COST-*、R-CTL-* |
| `rulebook_sync.md` | 以 `.sync` 回寫父層之元件:重產後送出之手法、多個實例共用同一份數據時之循環防護(`WTree` 之 `selections`)、與現行程式之出入 | 〈雙向綁定組件的「重產 + emit」與多組件共用數據的循環防護〉(標題不帶節號) | — |

新增規則寫入所屬分檔;新增節時於上表加列。
