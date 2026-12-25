import assert from 'assert/strict'
import { light, dark, flatLight, resolveColors } from '../src/js/colorSelectColors.mjs'


//unit-colorSelectColors: WColorSelect之顏色預設表與取色次序, 以及對比受檢配對
//  對比依WCAG 2相對亮度公式於本檔自行計算, 半透明色先疊在其底上


//LIGHT, 淺色預設逐字釘住(未給顏色之既有使用者所見之色, 不得改字)
let LIGHT = {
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

//DARK, 深色預設; 不受檢配對之鍵(邊框、色塊框、漣漪)只由此釘住
let DARK = {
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


//套件焦點色, 不分主題
let OUTLINE = '#1e88e5'


//parse, '#rgb'、'#rrggbb'、'rgb()'、'rgba()'轉[r,g,b,a]
let parse = (c) => {
    if (c.startsWith('#')) {
        let h = c.slice(1)
        h = h.length === 3 ? h.split('').map((x) => x + x).join('') : h
        assert.equal(h.length, 6, c)
        return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1)
    }
    let v = c.match(/[\d.]+/g).map(Number)
    assert.ok(v.length === 3 || v.length === 4, c)
    return v.length === 3 ? v.concat(1) : v
}

//over, 前景疊在不透明底上
let over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1)

//lum與ratio, WCAG相對亮度與對比值
let lum = (c) => {
    let l = c.slice(0, 3).map((v) => {
        v /= 255
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]
}
let ratio = (a, b) => {
    let [p, q] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (p + 0.05) / (q + 0.05)
}


//stack, 由上而下之各層鍵疊成不透明色
let stack = (t, keys) => {
    let c = parse(t[keys[keys.length - 1]])
    assert.equal(c[3], 1, keys[keys.length - 1])
    for (let i = keys.length - 2; i >= 0; i--) {
        c = over(parse(t[keys[i]]), c)
    }
    return c
}


//PAIRS, 受檢配對[前景層, 對照底層, 門檻, 只檢查深色]
let P = 'panelBackgroundColor'
let PAIRS = [
    [['menuIconColor', 'menuBackgroundColor'], ['menuBackgroundColor'], 3],
    [['menuIconColor', P], [P], 3],
    [['menuIconColorHover', 'menuBackgroundColorHover'], ['menuBackgroundColorHover'], 3],
    [['menuIconColorHover', P], [P], 3],
    [['menuIconColorActive', 'menuBackgroundColorActive'], ['menuBackgroundColorActive'], 3],
    [['menuTextColor', 'menuBackgroundColor'], ['menuBackgroundColor'], 4.5],
    [['menuTextColorHover', 'menuBackgroundColorHover'], ['menuBackgroundColorHover'], 4.5],
    [['menuTextColorActive', 'menuBackgroundColorActive'], ['menuBackgroundColorActive'], 4.5],
    [['inputTextColor', 'inputBackgroundColor'], ['inputBackgroundColor'], 4.5],
    [['inputTextColor', 'inputBackgroundColorHover'], ['inputBackgroundColorHover'], 4.5],
    [['inputTextColor', 'inputBackgroundColorActive'], ['inputBackgroundColorActive'], 4.5],
    [['inputLabelColor', P], [P], 4.5],
    //輸入框之邊框與底在同一元素, 邊框疊在輸入框底上, 再與面板比
    [['inputBorderColor', 'inputBackgroundColor'], [P], 3],
    [['inputBorderColorHover', 'inputBackgroundColorHover'], [P], 3],
    [['inputBorderColorActive', 'inputBackgroundColorActive'], [P], 3],
    [['barSliderBackgroundColor', P], [P], 3],
    [['barSliderBackgroundColorHover', P], [P], 3],
    [['btnTextColor', 'btnBackgroundColor', P], ['btnBackgroundColor', P], 4.5],
    [['btnTextColorHover', 'btnBackgroundColorHover', P], ['btnBackgroundColorHover', P], 4.5],
    [['btnTextColorActive', 'btnBackgroundColorActive', P], ['btnBackgroundColorActive', P], 4.5],
    [['outlineColorFocus', P], [P], 3],
    [['outlineColorFocus', 'menuBackgroundColor'], ['menuBackgroundColor'], 3],
    //以下為原版面之部位(工具列底、值域條), 淺色為既有配色而不檢查
    [['barProgColor', 'barProgBackgroundColor', P], ['barProgBackgroundColor', P], 3, true],
    [['menuIconColor', 'toolBackgroundColor'], ['toolBackgroundColor'], 3, true],
    [['menuIconColorHover', 'toolBackgroundColor'], ['toolBackgroundColor'], 3, true],
    [['menuIconColorActive', 'toolBackgroundColor'], ['toolBackgroundColor'], 3, true],
]


describe('unit-colorSelectColors', function() {

    it('light逐字等於既有預設, dark逐字等於所定配色, 兩者鍵相同; flatLight只含light已有之鍵', function() {
        assert.deepEqual(light, LIGHT)
        assert.deepEqual(dark, DARK)
        assert.deepEqual(Object.keys(dark), Object.keys(light))
        assert.deepEqual(flatLight, {
            menuIconColor: '#707070',
            menuIconColorHover: '#444',
            menuIconColorActive: '#222',
            inputBorderColor: '#8c8c8c',
            inputBorderColorHover: '#666',
            inputBorderColorActive: '#1565C0',
        })
    })

    it('全未給: 依主題與版面取預設; theme只認dark, panelMode只認flat', function() {
        assert.deepEqual(resolveColors({}), LIGHT)
        assert.deepEqual(resolveColors({}, {}), LIGHT)
        for (let theme of ['light', undefined, null, '', 'DARK', 'abc', 1, {}]) {
            assert.deepEqual(resolveColors({}, { theme }), LIGHT, String(theme))
        }
        assert.deepEqual(resolveColors({}, { theme: 'dark' }), DARK)
        assert.deepEqual(resolveColors({}, { panelMode: 'flat' }), { ...LIGHT, ...flatLight })
        assert.deepEqual(resolveColors({}, { panelMode: 'flat', theme: 'dark' }), DARK, '深色不取flatLight')
        for (let panelMode of ['boxed', undefined, null, '', 'FLAT', 1]) {
            assert.deepEqual(resolveColors({}, { panelMode }), LIGHT, String(panelMode))
        }
    })

    it('給予者優先於任何預設, 逐鍵獨立; 等於某組預設之值仍算給予', function() {
        for (let k of Object.keys(LIGHT)) {
            assert.deepEqual(resolveColors({ [k]: '#123456' }), { ...LIGHT, [k]: '#123456' }, k)
            assert.deepEqual(resolveColors({ [k]: '#123456' }, { theme: 'dark' }), { ...DARK, [k]: '#123456' }, k)
            assert.deepEqual(resolveColors({ [k]: LIGHT[k] }, { theme: 'dark' }), { ...DARK, [k]: LIGHT[k] }, k)
            assert.deepEqual(resolveColors({ [k]: LIGHT[k] }, { panelMode: 'flat' }), { ...LIGHT, ...flatLight, [k]: LIGHT[k] }, k)
        }
    })

    it('未給予之值(undefined、null、空字串、非字串)取預設; 非顏色鍵不出現於結果; 不改寫輸入與預設表', function() {
        for (let v of [undefined, null, '', 0, 123, true, NaN, {}, ['#fff']]) {
            assert.deepEqual(resolveColors({ menuIconColor: v, borderColor: v }, { theme: 'dark' }), DARK, String(v))
        }
        let props = { value: '#fff', size: 200, menuIconColor: '#123456' }
        let r = resolveColors(props, { theme: 'dark' })
        assert.deepEqual(Object.keys(r), Object.keys(DARK))
        r.borderColor = 'changed'
        assert.deepEqual(dark, DARK)
        assert.deepEqual(light, LIGHT)
        assert.deepEqual(props, { value: '#fff', size: 200, menuIconColor: '#123456' })
    })

    it('對比計算自檢: 黑白21, 同色1, 半透明先疊底', function() {
        assert.equal(ratio(parse('#000'), parse('#fff')).toFixed(2), '21.00')
        assert.equal(ratio(parse('#767676'), parse('#fff')).toFixed(2), '4.54')
        assert.equal(ratio(parse('#abc'), parse('#aabbcc')), 1)
        assert.deepEqual(over(parse('rgba(255,255,255,0.5)'), parse('#000')), [127.5, 127.5, 127.5, 1])
    })

    let themes = [
        { name: 'flat淺色', t: { ...resolveColors({}, { panelMode: 'flat' }), outlineColorFocus: OUTLINE }, dark: false },
        { name: 'dark', t: { ...resolveColors({}, { theme: 'dark' }), outlineColorFocus: OUTLINE }, dark: true },
    ]
    for (let { name, t, dark: isDark } of themes) {
        for (let [fs, bs, th, onlyDark] of PAIRS) {
            if (onlyDark && !isDark) {
                continue
            }
            it(`對比(${name}): ${fs[0]}對${bs.join('疊')}不低於${th}`, function() {
                let v = ratio(stack(t, fs), stack(t, bs))
                assert.ok(v >= th, `${v.toFixed(2)} < ${th}`)
            })
        }
    }

})
