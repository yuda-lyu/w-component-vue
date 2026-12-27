import assert from 'assert/strict'
import { channels, isColor, colorOr, roundChannel, parseValue, toValue, toCssColor, parseHex, formatHex, setChannel, formatChannel } from '../src/js/colorSelectValue.mjs'


//unit-colorSelectValue: 選色器待選色之狀態與換算
//  往返之期望值為輸入本身, 不取自被測物之輸出


//ST, 各通道皆不為端點且互異之狀態: rgb為(51, 102, 204)
let ST = { h: 220, s: 0.75, v: 0.8, a: 0.4 }


describe('unit-colorSelectValue', function() {
    this.timeout(180000)

    it('往返: 固定抽樣40萬組rgb經狀態後不失真', function() {
        let n = 400000
        let bads = []
        for (let i = 0; i < n; i++) {
            //以與256^3互質之步距走訪, 使三色版皆遍及全範圍
            let k = (i * 10007 + 1) % 16777216
            let r = k >> 16
            let g = (k >> 8) & 255
            let b = k & 255
            let c = toValue(parseValue({ r, g, b, a: 1 }))
            if (c !== `rgba(${r}, ${g}, ${b}, 1)`) {
                bads.push([r, g, b, c])
            }
        }
        assert.deepEqual(bads.slice(0, 5), [])
    })

    it('往返: 256種灰階, 且沿用目前狀態之色相; 黑色另沿用飽和度', function() {
        for (let i = 0; i < 256; i++) {
            let st = parseValue({ r: i, g: i, b: i, a: 1 }, ST)
            assert.equal(toValue(st), `rgba(${i}, ${i}, ${i}, 1)`)
            assert.deepEqual([st.h, st.s], i === 0 ? [220, 0.75] : [220, 0], `${i}`)
        }
    })

    it('往返: 256種8碼透明度', function() {
        for (let i = 0; i < 256; i++) {
            let hex = `#3366CC${i.toString(16).padStart(2, '0').toUpperCase()}`
            let { r, g, b, a } = parseHex(hex)
            assert.equal(formatHex(parseValue({ r, g, b, a })), i === 255 ? '#3366CC' : hex)
        }
    })

    it('parseValue: 狀態不取整; 未給目前狀態時不沿用; 有彩色時不沿用; 無效顏色拋錯', function() {
        let st = parseValue('rgba(245, 25, 225, 0.53)')
        assert.deepEqual(Object.keys(st).sort(), ['a', 'h', 's', 'v'])
        assert.ok(Math.abs(st.h - (300 + 60 * 20 / 220)) < 1e-9, `${st.h}`)
        assert.ok(Math.abs(st.s - 220 / 245) < 1e-12)
        assert.ok(Math.abs(st.v - 245 / 255) < 1e-12)
        assert.equal(st.a, 0.53)
        assert.deepEqual(parseValue('#808080'), { h: 0, s: 0, v: 128 / 255, a: 1 })
        assert.deepEqual(parseValue('#000'), { h: 0, s: 0, v: 0, a: 1 })
        assert.deepEqual(parseValue('#000', null), { h: 0, s: 0, v: 0, a: 1 })
        assert.equal(parseValue('#ff0000', ST).h, 0)
        assert.throws(() => parseValue(''))
        assert.throws(() => parseValue(null))
    })

    it('isColor: 可解析之非空字串為true, 其他為false而不拋錯', function() {
        for (let c of ['#3366CC', '#36c', 'rgba(1, 2, 3, 0.5)', 'hsl(120, 50%, 50%)', 'red', '#12']) {
            assert.equal(isColor(c), true, c)
        }
        for (let c of ['', ' ', 'abc', null, undefined, 0, 123, true, {}, [], { r: 1, g: 2, b: 3, a: 1 }]) {
            assert.equal(isColor(c), false, JSON.stringify(c))
        }
    })

    it('toValue: rgb為整數, 透明度至多3位', function() {
        assert.equal(toValue(ST), 'rgba(51, 102, 204, 0.4)')
        assert.equal(toValue({ ...ST, a: 0.5334 }), 'rgba(51, 102, 204, 0.533)')
        assert.equal(toValue({ h: 360, s: 1, v: 1, a: 1 }), 'rgba(255, 0, 0, 1)')
        assert.equal(toValue({ h: 0, s: 1, v: 1, a: 0 }), 'rgba(255, 0, 0, 0)')
    })

    it('toCssColor: 可辨識而非CSS顏色者換算, CSS顏色與不可辨識者原樣; 無CSS.supports者一律換算', function() {
        let ori = globalThis.CSS
        let asks = []
        try {
            globalThis.CSS = {
                supports: (k, v) => {
                    asks.push(k)
                    return ['red', '#3366CC', 'rgba(1, 2, 3, 0.5)'].includes(v)
                },
            }
            for (let c of ['red', '#3366CC', 'rgba(1, 2, 3, 0.5)', 'abc', 'FF8000', '#12345', '', null, undefined, 123, '{}']) {
                assert.equal(toCssColor(c), c, String(c))
            }
            assert.deepEqual(['#12', 'rgb(1,2)', 'rgb', 'hsv(210, 50%, 60%)', 'hsva(210, 50%, 60%, 0.5)'].map((c) => toCssColor(c)), ['rgba(18, 18, 18, 1)', 'rgba(1, 2, 0, 1)', 'rgba(0, 0, 0, 1)', 'rgba(77, 115, 153, 1)', 'rgba(77, 115, 153, 0.5)'])
            assert.deepEqual([...new Set(asks)], ['color'])
            for (let v of [undefined, {}]) {
                globalThis.CSS = v
                assert.deepEqual(['red', '#12', 'abc'].map((c) => toCssColor(c)), ['rgba(255, 0, 0, 1)', 'rgba(18, 18, 18, 1)', 'abc'])
            }
        }
        finally {
            if (ori === undefined) {
                delete globalThis.CSS
            }
            else {
                globalThis.CSS = ori
            }
        }
    })

    it('parseHex: 3、6、8碼, 不分大小寫, 頭尾空白與開頭井字號不計; 其他為null', function() {
        let c6 = { r: 51, g: 102, b: 204, a: null, short: false }
        let c3 = { ...c6, short: true }
        for (let t of ['#3366CC', '3366cc', ' #3366Cc ', '＃3366cc', '\t3366CC\n']) {
            assert.deepEqual(parseHex(t), c6, JSON.stringify(t))
        }
        for (let t of ['#36C', '36c', '＃36C', ' 36c']) {
            assert.deepEqual(parseHex(t), c3, JSON.stringify(t))
        }
        assert.deepEqual(parseHex('#3366CC66'), { ...c6, a: 0.4 })
        assert.deepEqual(parseHex('#3366CC00'), { ...c6, a: 0 })
        assert.deepEqual(parseHex('#3366CCFF'), { ...c6, a: 1 })
        let bads = ['', '#', '3', '36', '#36CF', '36CCF', '#3366CCF', '#3366CC667', '3366CG', '# 3366CC', '##3366CC', '#＃3366CC', '33 66 CC', '0x3366', 'red', 'rgb(0,0,0)', '３６Ｃ', null, undefined, 0, 336, true, {}, ['#36C'], NaN]
        for (let t of bads) {
            assert.equal(parseHex(t), null, String(t))
        }
    })

    it('formatHex: 大寫含#; 透明度小於1者8碼', function() {
        assert.equal(formatHex(ST), '#3366CC66')
        assert.equal(formatHex({ ...ST, a: 1 }), '#3366CC')
        assert.equal(formatHex({ ...ST, a: 0 }), '#3366CC00')
    })

    it('setChannel: 只改該通道; r、g、b與a取整, h、s、v不取整', function() {
        assert.equal(toValue(setChannel(ST, 'r', 99.6)), 'rgba(100, 102, 204, 0.4)')
        assert.equal(toValue(setChannel(ST, 'g', '7')), 'rgba(51, 7, 204, 0.4)')
        assert.equal(toValue(setChannel(ST, 'b', 0)), 'rgba(51, 102, 0, 0.4)')
        assert.deepEqual(setChannel(ST, 'h', 12.345), { ...ST, h: 12.345 })
        assert.deepEqual(setChannel(ST, 's', 0.12345), { ...ST, s: 0.12345 })
        assert.deepEqual(setChannel(ST, 'v', 0.98765), { ...ST, v: 0.98765 })
        assert.deepEqual(setChannel(ST, 'a', 0.987), { ...ST, a: 0.99 })
        //r、g、b於狀態亦為整數之結果, 不只字串相同
        assert.deepEqual(setChannel(ST, 'r', 99.6), setChannel(ST, 'r', 100))
        assert.deepEqual(setChannel(ST, 'g', 7.4), setChannel(ST, 'g', 7))
        assert.deepEqual(setChannel(ST, 'b', '20.5'), setChannel(ST, 'b', 21))
    })

    it('setChannel: 透明度之小數位數可由呼叫端給予, 不影響其他通道', function() {
        assert.deepEqual([undefined, 2, 3].map((n) => setChannel(ST, 'a', '0.5654', n).a), [0.57, 0.57, 0.565])
        assert.deepEqual([2, 3].map((n) => setChannel(ST, 'a', 0.004, n).a), [0, 0.004])
        assert.deepEqual(setChannel(ST, 'r', 99.6, 3), setChannel(ST, 'r', 100))
        assert.deepEqual(setChannel(ST, 's', 0.12345, 3), { ...ST, s: 0.12345 })
    })

    it('setChannel: 超界夾到範圍', function() {
        for (let key of ['h', 's', 'v', 'a']) {
            assert.equal(setChannel(ST, key, -5)[key], 0, key)
            assert.equal(setChannel(ST, key, 1000)[key], key === 'h' ? 360 : 1, key)
        }
        assert.equal(toValue(setChannel(ST, 'r', 300)), 'rgba(255, 102, 204, 0.4)')
        assert.equal(toValue(setChannel(ST, 'r', '-5')), 'rgba(0, 102, 204, 0.4)')
    })

    it('colorOr: 可辨識者原樣(本套件之色名先換算), 其餘回傳預設, 不拋錯', function() {
        for (let [c, want] of [['#336699', '#336699'], ['rgba(1, 2, 3, 0.5)', 'rgba(1, 2, 3, 0.5)'], ['#12', '#12'], ['steelblue', 'steelblue'], ['red', '#f44336'], ['blue darken-2', '#1976d2'], ['transparent', 'rgba(0,0,0,0)']]) {
            assert.equal(colorOr(c, 'DEF'), want, c)
        }
        for (let c of ['', ' ', '   ', 'zz', 'red zz', null, undefined, 5, NaN, true, {}, [], ['#336699']]) {
            assert.equal(colorOr(c, 'DEF'), 'DEF', String(c))
        }
    })

    it('setChannel: 無效者回原狀態物件', function() {
        for (let v of ['', '-', 'abc', '0x10', 'Infinity', Infinity, NaN, null, undefined, true, {}]) {
            for (let key of Object.keys(channels)) {
                assert.equal(setChannel(ST, key, v), ST, `${key} ${String(v)}`)
            }
        }
    })

    it('setChannel: 改r、g、b而成灰階或黑色時沿用色相(黑色另沿用飽和度), 透明度不失真', function() {
        let st = parseValue({ r: 100, g: 100, b: 200, a: 0.533 })
        let gray = setChannel(st, 'b', 100)
        assert.deepEqual([gray.h, gray.s, gray.a], [240, 0, 0.533])
        for (let i = 0; i < 255; i++) { //8碼色碼之透明度: 改色後末2碼不變
            let x = i.toString(16).toUpperCase().padStart(2, '0')
            assert.equal(formatHex(setChannel(parseValue(`#3366CC${x}`), 'r', 10)), `#0A66CC${x}`)
        }
        let dark = parseValue({ r: 0, g: 0, b: 200, a: 1 })
        let black = setChannel(dark, 'b', 0)
        assert.deepEqual([black.h, black.s, black.v], [240, 1, 0])
    })

    it('formatChannel與roundChannel: r、g、b、h整數, s、v、a至多2位且不留尾零', function() {
        let st = { h: 220.6, s: 0.756, v: 0.8, a: 0.053 }
        assert.deepEqual(['h', 's', 'v', 'a'].map((k) => formatChannel(st, k)), ['221', '0.76', '0.8', '0.05'])
        assert.deepEqual(['r', 'g', 'b'].map((k) => formatChannel(ST, k)), ['51', '102', '204'])
        assert.deepEqual(['s', 'v', 'a'].map((k) => formatChannel({ h: 0, s: 0, v: 1, a: 0.5 }, k)), ['0', '1', '0.5'])
        assert.deepEqual(['r', 'g', 'b', 'h'].map((k) => roundChannel(k, 12.5)), [13, 13, 13, 13])
        assert.equal(roundChannel('a', 0.555), 0.56)
        assert.equal(roundChannel('a', 0.5554, 3), 0.555)
    })

    it('channels: 上限與小數位數', function() {
        assert.deepEqual(Object.entries(channels).map(([k, v]) => `${k}${v.max}/${v.digits}`).join(), 'r255/0,g255/0,b255/0,h360/0,s1/2,v1/2,a1/2')
    })

})
