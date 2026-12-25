import numOr from './numOr.mjs'


//colorSelectLayout: WColorSelect直式版面(panelMode為'flat')之尺寸換算, 不碰DOM
//  各列等寬、上下對齊, 故欄寬與球徑由此固定, 不由個別prop決定


//rows, 固定之列高與欄寬, 單位px
let rows = {
    barHeight: 22, //色相與透明度
    barTrack: 10,
    barBall: 16,
    modeHeight: 28, //數值模式
    channelHeight: 28, //通道
    channelTrack: 6,
    channelBall: 12,
    channelLabel: 12,
    channelGap: 8,
    channelInput: 46,
    inputHeight: 24,
    confirmHeight: 28, //HEX與確認鈕
    hexInput: 72, //HEX輸入框之最小寬
}


/**
 * 計算直式版面之各尺寸
 *
 * @param {Object} props 輸入尺寸物件，各鍵為有效數字或數字字串，不合格者取預設
 * @param {Number} [props.size=200] 輸入內容寬度，須大於0，小於160者以160計
 * @param {Number} [props.space=10] 輸入區塊間距，須不小於0
 * @param {Number} [props.colorBlockSize=20] 輸入色塊邊長，須不小於0，工具列放不下時縮小
 * @param {Number} [props.colorBlockBorderWidth=1] 輸入色塊框線寬，須不小於0，工具列放不下時縮小
 * @param {Number} [props.menuIconSize=20] 輸入圖示邊長，須不小於0，工具列放不下時縮小
 * @returns {Object} 回傳物件，contentWidth為內容寬，space為區塊間距，padding為四邊內距，iconSize為圖示邊長，blockBorderWidth為色塊框線寬，blockSize為色塊邊長，surfaceHeight為色域高，toolHeight為工具列高，sliderWidth為通道滑桿寬，width為含內距與外框之總寬，height為含內距與外框之總高，單位皆為px
 */
function calcFlatLayout(props) {

    let contentWidth = Math.max(numOr(props.size, 200, { gt: 0 }), 160)
    let space = numOr(props.space, 10, { min: 0 })

    //padding, 滑桿之球可越出軌端8px
    let padding = Math.max(space, 8)

    //工具列由左而右: 切換群組(兩個圖示各寬iconSize+8, 內距與外框6)、間隔8、取色鈕(iconSize+8)、間隔8、兩色塊與框線
    let iconSize = Math.min(numOr(props.menuIconSize, 20, { min: 0 }), Math.floor((contentWidth - 64) / 3))
    let rest = contentWidth - 3 * iconSize - 46
    let blockBorderWidth = Math.min(numOr(props.colorBlockBorderWidth, 1, { min: 0 }), Math.floor(rest / 2))
    let blockSize = Math.min(numOr(props.colorBlockSize, 20, { min: 0 }), Math.floor((rest - 2 * blockBorderWidth) / 2))

    let surfaceHeight = Math.round(contentWidth * 0.67)
    let toolHeight = Math.max(28, iconSize + 8, blockSize + 2 * blockBorderWidth)

    let sliderWidth = contentWidth - rows.channelLabel - rows.channelInput - 2 * rows.channelGap

    return {
        contentWidth,
        space,
        padding,
        iconSize,
        blockBorderWidth,
        blockSize,
        surfaceHeight,
        toolHeight,
        sliderWidth,
        width: contentWidth + 2 * padding + 2,
        height: toolHeight + surfaceHeight + 2 * rows.barHeight + rows.modeHeight + 4 * rows.channelHeight + rows.confirmHeight + 5 * space + 2 * padding + 2,
    }
}


export { rows }
export default calcFlatLayout
