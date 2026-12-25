import isestr from 'wsemi/src/isestr.mjs'


//colorSelectColors: WColorSelect各顏色prop之預設色, 為唯一擁有者(元件之宣告預設皆為null, 未給時由此取色)
//  鍵同WColorSelect之prop名; light與dark之鍵須完全相同
//  對比門檻: 文字4.5, 圖示、輸入框邊框、輪廓、拖曳球3; dark與flatLight(併入light後)須達, 由unit-colorSelectColors逐配對驗證, 改色時須重驗


//light, 淺色配色
let light = {
    colorBlockBorderColor: '#ddd',
    colorTextColor: '#000',
    panelBackgroundColor: '#fff',
    panelBorderColor: '#ddd',
    toolBackgroundColor: '#f5f5f5',
    menuIconColor: '#aaa',
    menuIconColorHover: '#999',
    menuIconColorActive: '#666',
    borderColor: '#ddd',
    borderColorHover: '#ccc',
    borderColorActive: '#777',
    menuTextColor: '#444',
    menuTextColorHover: '#222',
    menuTextColorActive: '#000',
    menuBackgroundColor: '#fff',
    menuBackgroundColorHover: '#f9f9f9',
    menuBackgroundColorActive: '#f2f2f2',
    inputBorderColor: '#ccc',
    inputBorderColorHover: '#b5b5b5',
    inputBorderColorActive: '#aaa',
    inputBackgroundColor: '#fff',
    inputBackgroundColorHover: '#fafafa',
    inputBackgroundColorActive: '#f2f2f2',
    inputTextColor: '#000',
    inputLabelColor: '#666',
    barProgColor: '#74a4d9',
    barProgBackgroundColor: '#eee',
    barSliderBackgroundColor: '#1565C0',
    barSliderBackgroundColorHover: '#1976D2',
    btnRippleColor: 'rgba(255,255,255,0.4)',
    btnTextColor: '#000',
    btnTextColorHover: '#222',
    btnTextColorActive: '#222',
    btnBackgroundColor: 'rgb(241,241,241)',
    btnBackgroundColorHover: 'rgb(236,236,236)',
    btnBackgroundColorActive: 'rgb(236,236,236)',
    btnBorderColor: 'transparent',
    btnBorderColorHover: 'transparent',
    btnBorderColorActive: 'transparent',
}


//dark, 深色配色
let dark = {
    colorBlockBorderColor: 'rgba(255,255,255,0.35)',
    colorTextColor: '#ececee',
    panelBackgroundColor: '#26272a',
    panelBorderColor: 'rgba(255,255,255,0.22)',
    toolBackgroundColor: '#2e3034',
    menuIconColor: '#a4a6ab',
    menuIconColorHover: '#fff',
    menuIconColorActive: '#fff',
    borderColor: 'rgba(255,255,255,0.14)',
    borderColorHover: 'rgba(255,255,255,0.24)',
    borderColorActive: 'rgba(255,255,255,0.24)',
    menuTextColor: '#a4a6ab',
    menuTextColorHover: '#fff',
    menuTextColorActive: '#fff',
    menuBackgroundColor: '#1a1b1d',
    menuBackgroundColorHover: '#34363a',
    menuBackgroundColorActive: '#46484e',
    inputBorderColor: 'rgba(255,255,255,0.38)',
    inputBorderColorHover: 'rgba(255,255,255,0.55)',
    inputBorderColorActive: '#5cc8e6',
    inputBackgroundColor: '#1a1b1d',
    inputBackgroundColorHover: '#1a1b1d',
    inputBackgroundColorActive: '#1a1b1d',
    inputTextColor: '#ececee',
    inputLabelColor: '#a4a6ab',
    barProgColor: '#b4b6bb',
    barProgBackgroundColor: 'rgba(255,255,255,0.24)',
    barSliderBackgroundColor: '#f2f2f3',
    barSliderBackgroundColorHover: '#fff',
    btnRippleColor: 'rgba(255,255,255,0.4)',
    btnTextColor: '#ececee',
    btnTextColorHover: '#fff',
    btnTextColorActive: '#fff',
    btnBackgroundColor: 'rgba(255,255,255,0.14)',
    btnBackgroundColorHover: 'rgba(255,255,255,0.24)',
    btnBackgroundColorActive: 'rgba(255,255,255,0.24)',
    btnBorderColor: 'transparent',
    btnBorderColorHover: 'transparent',
    btnBorderColorActive: 'transparent',
}


//flatLight, 直式版面(panelMode為'flat')於淺色時覆寫light之鍵: 圖示與輸入框直接置於面板底色上, light之淺灰對比不足
let flatLight = {
    menuIconColor: '#707070',
    menuIconColorHover: '#444',
    menuIconColorActive: '#222',
    inputBorderColor: '#8c8c8c',
    inputBorderColorHover: '#666',
    inputBorderColorActive: '#1565C0',
}


/**
 * 決定WColorSelect之各顏色，已給予者照用，未給予(非字串或空字串)者取預設
 *
 * 以值判斷是否給予，不看是否傳入，故執行中由有效改為null或空字串時即回到預設；預設之取用次序為flatLight(僅直式版面且淺色)、dark或light
 *
 * @param {Object} props 輸入元件props物件
 * @param {Object} [opt={}] 輸入設定物件，預設{}
 * @param {String} [opt.panelMode='boxed'] 輸入版面字串，只認'flat'，其他皆視為'boxed'
 * @param {String} [opt.theme='light'] 輸入配色字串，只認'dark'，其他皆視為'light'
 * @returns {Object} 回傳各顏色物件，鍵同light，值未經convertColor轉換
 */
function resolveColors(props, opt = {}) {

    //def
    let def = light
    if (opt.theme === 'dark') {
        def = dark
    }
    else if (opt.panelMode === 'flat') {
        def = { ...light, ...flatLight }
    }

    let r = {}
    Object.keys(def).forEach((k) => {
        r[k] = isestr(props[k]) ? props[k] : def[k]
    })

    return r
}


export {
    light,
    dark,
    flatLight,
    resolveColors
}
