import assert from 'assert'
import * as layout from '../src/js/panelDivideLayout.mjs'


//unit-panelDivideLayout: WPanelDivideMulti之佈局與分隔條位置計算


let { toCount, parseLayouts, evenBounds, isBounds, normalizeBounds, limitBound, limitBounds, dragBound, moveBound } = layout


let near = (a, b) => {
    assert.strictEqual(a.length, b.length, `${JSON.stringify(a)} != ${JSON.stringify(b)}`)
    a.forEach((v, i) => {
        assert.ok(Math.abs(v - b[i]) < 1e-9, `[${i}] ${v} != ${b[i]}`)
    })
}

//sizes, 各區尺寸
let sizes = (rs, size) => [...rs, 1].map((v, i) => (v - (i > 0 ? rs[i - 1] : 0)) * size)


describe('unit-panelDivideLayout', function() {

    it('toCount: 正整數原樣且無上限, 數字字串視同數字, 小數捨去, 小於1與無效者(含非十進位寫法之字串)為1', function() {
        let ins = [1, 3, 4, 25, 2.7, 0.5, 0, -2, NaN, Infinity, -Infinity, null, undefined, true, '3', '2.9', '', ' ', 'abc', {}, ' 4 ', '1e1', 1e6, '0x10', '0b11', 'Infinity', [3]]
        assert.deepStrictEqual(ins.map(toCount), [1, 3, 4, 25, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 2, 1, 1, 1, 1, 4, 10, 1e6, 1, 1, 1, 1])
    })

    it('parseLayouts: 字串與物件皆可, text未給或非字串時為rows:cols, 無效元素略過', function() {
        let r = parseLayouts(['1:2', { rows: 10, cols: 12, text: '大' }, { rows: 2, cols: 3, text: 7 }, { rows: 4, cols: 1, text: '' }, '0:1', '1:0', '2', 'a:b', ' 3:3', '3:3 ', { rows: 1.5, cols: 1 }, { rows: 1, cols: '2' }, { rows: Infinity, cols: 1 }, { rows: NaN, cols: 1 }, null, 5, ['1:1']])
        assert.deepStrictEqual(r, [
            { rows: 1, cols: 2, text: '1:2' },
            { rows: 10, cols: 12, text: '大' },
            { rows: 2, cols: 3, text: '2:3' },
            { rows: 4, cols: 1, text: '4:1' },
        ])
        assert.deepStrictEqual(parseLayouts(null), [])
        assert.deepStrictEqual(parseLayouts('1:1'), [])
        assert.deepStrictEqual(parseLayouts([]), [])
    })

    it('parseLayouts: rows與cols相同者只列一次; 給定文字一致或僅一個有給時用之, 不同者以rows:cols並標記衝突', function() {
        let r = parseLayouts(['2:2', { rows: 2, cols: 2, text: 'x' }, '1:2', '2:1', '1:2'])
        assert.deepStrictEqual(r, [{ rows: 2, cols: 2, text: 'x' }, { rows: 1, cols: 2, text: '1:2' }, { rows: 2, cols: 1, text: '2:1' }])
        let same = parseLayouts([{ rows: 2, cols: 2, text: 'x' }, { rows: 2, cols: 2, text: 'x' }])
        assert.deepStrictEqual(same, [{ rows: 2, cols: 2, text: 'x' }])
        //衝突者不論順序結果相同
        let a = parseLayouts([{ rows: 3, cols: 1, text: 'p' }, { rows: 3, cols: 1, text: 'q' }])
        let b = parseLayouts([{ rows: 3, cols: 1, text: 'q' }, { rows: 3, cols: 1, text: 'p' }])
        assert.deepStrictEqual(a, [{ rows: 3, cols: 1, text: '3:1', conflict: true }])
        assert.deepStrictEqual(a, b)
    })

    it('evenBounds與normalizeBounds: 有效者回傳副本, 長度不符、遞減、超出0~1、非數字者均分', function() {
        near(evenBounds(5), [0.2, 0.4, 0.6, 0.8])
        near(evenBounds(2), [0.5])
        assert.deepStrictEqual(evenBounds(1), [])
        let bs = [0, 0.3, 0.3, 1]
        let r = normalizeBounds(bs, 5)
        assert.deepStrictEqual(r, bs)
        assert.notStrictEqual(r, bs)
        for (let v of [[0.5], [0.6, 0.5, 0.7, 0.8], [0.1, 0.2, 0.3, 1.1], [-0.1, 0.2, 0.3, 0.4], [0.1, NaN, 0.3, 0.4], [0.1, '0.2', 0.3, 0.4], null]) {
            assert.strictEqual(isBounds(v, 5), false, JSON.stringify(v))
            near(normalizeBounds(v, 5), [0.2, 0.4, 0.6, 0.8])
        }
        assert.strictEqual(isBounds([], 1), true)
        assert.strictEqual(isBounds([0.5, 0.7, 0.9, 1], 5), true)
    })

    it('limitBound: 不可越過相鄰分隔條與0~1, 並依前後兩區之最小與最大尺寸限制', function() {
        let bs = [0.2, 0.5, 0.9]
        assert.strictEqual(limitBound(bs, 1, 0.1, 1000), 0.2)
        assert.strictEqual(limitBound(bs, 1, 0.95, 1000), 0.9)
        assert.strictEqual(limitBound([0.5], 0, -3, 1000), 0)
        assert.strictEqual(limitBound([0.5], 0, 3, 1000), 1)
        near([limitBound(bs, 1, 0.21, 1000, 100)], [0.3])
        near([limitBound(bs, 1, 0.89, 1000, 100)], [0.8])
        near([limitBound(bs, 1, 0.8, 1000, null, 400)], [0.6])
        near([limitBound(bs, 1, 0.3, 1000, null, 400)], [0.5]) //後區最大400, 故不得小於0.9-0.4
        assert.strictEqual(limitBound(bs, 1, 0.21, 0, 100), 0.21) //尺寸未知時不套用
        assert.strictEqual(limitBound(bs, 1, 0.45, 1000, 100, 400), 0.5) //符合限制者不動
    })

    it('limitBound: 限制互斥時後套用者覆蓋, 後區優先於前區', function() {
        //前區(0~r)與後區(r~1)各限300px以上、100px以下
        near([limitBound([0.5], 0, 0.5, 1000, 300, 100)], [0.9])
        //僅前區互斥: 前區最大大於前區最小
        near([limitBound([0.5], 0, 0.5, 1000, 300, null)], [0.5])
        near([limitBound([0.5], 0, 0.1, 1000, 600, null)], [0.4]) //後區最小600優先於前區最小600
    })

    it('limitBound: 最小大於最大時判定順序同既有分割元件(各區尺寸先量一次, 兩項皆以該值判定)', function() {
        //前區恰等於最大值200(小於最小值300): 只套最小值→0.3, 後區再依該位置判定
        near([limitBound([0.2, 0.45], 0, 0.2, 1000, 300, 200)], [0.15])
        //後區恰等於最大值200(小於最小值300): 只套後區最小值
        near([limitBound([0.1, 0.5], 0, 0.1, 1000, 300, 200)], [0.2])
    })

    it('limitBounds: 給定比例使多區小於最小尺寸而總尺寸放得下時, 各區皆不小於最小尺寸; 已符合者原值不變', function() {
        for (let bs of [[0.86, 0.96], [0.01, 0.02], [0.9, 0.91, 0.92, 0.93], [0, 0, 0, 1], [0.5, 0.5]]) {
            let r = limitBounds(bs, 805, 104)
            assert.ok(sizes(r, 805).every((v) => v >= 104 - 1e-6), JSON.stringify(sizes(r, 805)))
            assert.strictEqual(isBounds(r, bs.length + 1), true)
        }
        let ok = [0.21, 0.47, 0.83]
        assert.deepStrictEqual(limitBounds(ok, 1000, 100), ok)
        assert.deepStrictEqual(ok, [0.21, 0.47, 0.83])
        //恰放得下: 各區均為最小尺寸
        near(limitBounds([0, 0], 300, 100), [1 / 3, 2 / 3])
        near(limitBounds([1, 1], 300, 100), [1 / 3, 2 / 3])
        //兩條給在同一處: 前條往前讓出最小尺寸, 後條不動
        near(limitBounds([0.25, 0.25], 800, 100), [0.125, 0.25])
        //尺寸為0時不動
        assert.deepStrictEqual(limitBounds([0.1, 0.2], 0, 100), [0.1, 0.2])
    })

    it('limitBounds: 總尺寸放不下最小尺寸時仍為遞增且於0~1', function() {
        for (let bs of [[0.1, 0.2], [0.5, 0.9], [0.3, 0.6]]) {
            assert.strictEqual(isBounds(limitBounds(bs, 200, 120), 3), true)
        }
        assert.strictEqual(isBounds(limitBounds([0.1, 0.2], 800, 400, 100), 3), true)
    })

    it('limitBounds: 最大尺寸亦套用', function() {
        near(limitBounds([0.1], 1000, null, 600), [0.4])
        near(limitBounds([0.9], 1000, null, 600), [0.6])
    })

    it('limitBounds: 放不下最小尺寸時與給定比例無關, 由末區起各給足最小尺寸, 首區收其餘, 不足者為0', function() {
        for (let bs of [[0.1, 0.2], [0.9, 0.95], [0.2, 0.6]]) {
            near(limitBounds(bs, 250, 100), [0.2, 0.6]) //各區為50、100、100
        }
        near(limitBounds([0.8, 0.8], 1000, 400), [0.2, 0.6]) //200、400、400
        near(limitBounds([1 / 3, 2 / 3], 800, 400), [0, 0.5]) //0、400、400
        near(limitBounds([0.25, 0.5, 0.75], 250, 100), [0, 0.2, 0.6]) //0、50、100、100
        near(limitBounds([0.5], 300, 400), [0]) //末區亦不足: 收全部
        assert.deepStrictEqual(limitBounds([0.3, 0.6], 300, Infinity), [0, 0])
    })

    it('limitBounds: 最大尺寸之總和小於總尺寸時與給定比例無關, 由末區起各給足最大尺寸, 首區收其餘', function() {
        for (let bs of [[1 / 3, 2 / 3], [0, 0], [0.9, 1]]) {
            near(limitBounds(bs, 900, null, 250), [400 / 900, 650 / 900]) //400、250、250
        }
        near(limitBounds([0.375], 300, 100, 100), [2 / 3]) //最小等於最大而仍有餘: 200、100
        for (let max of [0, -5]) {
            assert.deepStrictEqual(limitBounds([0.5, 0.7], 1000, null, max), [1, 1])
        }
    })

    it('limitBounds與dragBound: 最小大於最大時以最小為準', function() {
        near(limitBounds([0.1, 0.2], 1000, 300, 100), [0.4, 0.7]) //放得下最小: 400、300、300
        near(limitBounds([0.1, 0.2], 800, 300, 100), [0.25, 0.625]) //放不下最小: 200、300、300
        near(limitBounds([0.1, 0.2], 900, 300, 100), [1 / 3, 2 / 3]) //恰放得下最小: 各300
        near([dragBound([1 / 3, 2 / 3], 0, 0.1, 900, 300, 100)], [1 / 3])
    })

    it('limitBound與limitBounds: 只有尺寸0不套用限制, 尺寸1亦套用', function() {
        assert.strictEqual(limitBound([0.5], 0, 0.2, 1, 100), 0)
        near(limitBounds([0.1, 0.2], 1, 0.3), [0.3, 0.6])
    })

    it('moveBound: 只有被拖曳者移動; 沿用給定值不改變畫面時保留給定值, 否則改記畫面上之值', function() {
        //未套限制者: 畫面值即給定值
        assert.deepStrictEqual(moveBound([0.2, 0.5], [0.2, 0.5], 0, 0.4), [0.4, 0.5])
        //給定值被最小寬推開而他條再套限制後仍與畫面相同: 保留給定之0.96
        let raw = [0.86, 0.96]
        near(moveBound(raw, limitBounds(raw, 800, 104), 0, 0.3, 800, 104), [0.3, 0.96])
        //三區各最小250共750, 面板800: 只餘50px亦可移動
        near(moveBound([0.3125, 0.625], [0.3125, 0.625], 1, 0.6875, 800, 250), [0.3125, 0.6875])
        //沿用給定值會使順序顛倒: 改用畫面值
        assert.deepStrictEqual(moveBound([0.2, 0.5], [0.3, 0.6], 0, 0.55), [0.55, 0.6])
        assert.deepStrictEqual(moveBound([0.2, 0.5], [0.2, 0.5], 1, 0.25), [0.2, 0.25])
        //沿用給定值會使被拖曳者偏離(他條被最小寬推開前之給定值使最大寬限制生效): 改用畫面值
        let raw2 = [0.5, 0.99]
        let shown2 = limitBounds(raw2, 800, 104, 600)
        near(shown2, [0.5, 0.87])
        near(moveBound(raw2, shown2, 0, 0.2, 800, 104, 600), [0.2, 0.87])
        //不改動傳入之陣列
        let kept = [0.2, 0.5]
        moveBound(kept, [0.3, 0.6], 0, 0.4)
        assert.deepStrictEqual(kept, [0.2, 0.5])
    })

    it('limitBounds: 給最大尺寸而放得下時, 各區皆不大於最大尺寸; 最小與最大並給時皆符合', function() {
        near(limitBounds([0.043, 0.36], 714, 8, 266), [182 / 714, 448 / 714])
        near(limitBounds([0.1, 0.35], 600, null, 260), [80 / 600, 340 / 600])
        near(limitBounds([0, 0], 300, 90, 110), [90 / 300, 190 / 300])
        near(limitBounds([1, 1], 300, 90, 110), [110 / 300, 210 / 300])
        //恰放得下: 各區均為最大尺寸
        near(limitBounds([0, 0], 300, null, 100), [1 / 3, 2 / 3])
        //已符合者原值不變, 且不改動傳入之陣列
        let ok = [0.3, 0.6]
        assert.deepStrictEqual(limitBounds(ok, 1000, 100, 450), ok)
        assert.deepStrictEqual(ok, [0.3, 0.6])
    })

    it('limitBounds: 最小尺寸為NaN者視為未給, 最大尺寸照樣使各區皆符合', function() {
        near(limitBounds([0.043, 0.36], 714, NaN, 266), [182 / 714, 448 / 714])
        near(limitBounds([0.043, 0.36], 714, null, 266), [182 / 714, 448 / 714])
    })

    it('dragBound: 依limitBound停於可動範圍; 各區無法同時符合限制時全部分隔條停在原處', function() {
        assert.strictEqual(dragBound([0.2, 0.5], 0, 0.9, 1000), 0.5)
        near([dragBound([0.2, 0.5], 0, 0.45, 1000, 100)], [0.4])
        near([dragBound([0.2, 0.5], 1, 0.9, 1000, null, 400)], [0.6])
        near([dragBound([0.2, 0.5], 1, 0.55, 1000, null, 400)], [0.6]) //後區最大400
        near([dragBound([0.3, 0.6], 0, 0.35, 1000, null, 400)], [0.35])
        near([dragBound([0.4, 0.7], 1, 0.65, 1000, null, 400)], [0.65])
        near([dragBound([0.3125, 0.625], 1, 0.9, 800, 250)], [0.6875]) //三區各最小250共750, 只餘50px亦可拖
        for (let [s, size, min, max] of [[[400 / 900, 650 / 900], 900, null, 250], [[0, 0.5], 800, 400, null], [[0.4, 0.7], 1000, 300, 100]]) {
            for (let r of [-1, 0, 0.2, 0.6, 1]) {
                assert.strictEqual(dragBound(s, 0, r, size, min, max), s[0])
                assert.strictEqual(dragBound(s, 1, r, size, min, max), s[1])
            }
        }
        assert.strictEqual(dragBound([0.3, 0.7], 0, 0.1, 0, null, 300), 0.1) //尺寸未知時不套用
        assert.strictEqual(dragBound([0.3, 0.7], 0, 0.1, 0, null, -5), 0.1) //同上, 最大尺寸為負亦同
        assert.strictEqual(dragBound([0.3, 0.7], 0, 0.5, 1, null, 0.1), 0.3) //尺寸1亦套用
    })

    it('moveBound: 各區無法同時符合限制(分隔條皆固定)時給定值全數保留, 總尺寸變大後可回復', function() {
        let raw = [0.3, 0.6]
        let shown = limitBounds(raw, 800, 400)
        near(shown, [0, 0.5])
        let r = moveBound(raw, shown, 1, dragBound(shown, 1, 0.9, 800, 400), 800, 400)
        assert.deepStrictEqual(r, raw)
        assert.notStrictEqual(r, raw)
        assert.deepStrictEqual(limitBounds(r, 1600, 400), raw)
        //總尺寸大於最大尺寸之總和而無法滿足者亦同, 總尺寸變小後可回復
        let shown2 = limitBounds(raw, 900, null, 250)
        near(shown2, [400 / 900, 650 / 900])
        let r2 = moveBound(raw, shown2, 1, dragBound(shown2, 1, 0.9, 900, null, 250), 900, null, 250)
        assert.deepStrictEqual(r2, raw)
        assert.deepStrictEqual(limitBounds(r2, 600, null, 250), raw)
    })

    //rander, 固定種子之亂數(mulberry32)
    let rander = (seed) => () => {
        seed = (seed + 0x6D2B79F5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }

    for (let [hasMin, hasMax] of [[true, false], [false, true], [true, true]]) {
        it(`limitBounds之連續性(隨機1000組, ${hasMin ? '有' : '無'}最小、${hasMax ? '有' : '無'}最大): 總尺寸200~1600px逐1px改變時任一分隔條之位移不大於1px`, function() {
            this.timeout(60000)
            let rand = rander(20261223 + (hasMin ? 1 : 0) + (hasMax ? 2 : 0))
            let bad = []
            let nCross = 0 //範圍內由放得下變為放不下(或相反)之組數
            for (let t = 0; t < 1000; t++) {
                let n = 2 + Math.floor(rand() * 5)
                let min = hasMin ? 20 + Math.floor(rand() * 500) : null
                let max = hasMax ? 20 + Math.floor(rand() * 700) : null
                let raw = Array.from({ length: n - 1 }, () => Math.round(rand() * 1000) / 1000).sort((a, b) => a - b)
                nCross += [min, max].some((v) => v !== null && v * n > 200 && v * n < 1600) ? 1 : 0
                let prev = null
                for (let size = 200; size <= 1600; size++) {
                    let px = limitBounds(raw, size, min, max).map((v) => v * size)
                    if (prev && px.some((v, i) => Math.abs(v - prev[i]) > 1 + 1e-6)) {
                        bad.push({ raw, size, min, max, prev, px })
                    }
                    prev = px
                }
            }
            assert.strictEqual(bad.length, 0, JSON.stringify(bad[0]))
            assert.ok(nCross > 500, String(nCross))
        })
    }

    //固定種子之隨機輸入: 列數2~6, 最小與最大各有無; 含均分、含0與1、放不下與最小大於最大
    for (let [hasMin, hasMax] of [[false, false], [true, false], [false, true], [true, true]]) {
        it(`limitBounds之性質(隨機10萬組, ${hasMin ? '有' : '無'}最小、${hasMax ? '有' : '無'}最大): 再套一次不變; 放得下時各區於最小與最大之間; 拖曳一條時他條不動`, function() {
            this.timeout(60000)
            let rand = rander(20261223 + (hasMin ? 1 : 0) + (hasMax ? 2 : 0))
            let bad = { valid: 0, idem: 0, fit: 0, rest: 0, others: 0, self: 0 }
            let first = {}
            let hit = (k, ok, info) => {
                if (!ok) {
                    bad[k] += 1
                    first[k] = first[k] || info
                }
            }
            let nFit = 0
            for (let t = 0; t < 100000; t++) {
                let n = 2 + Math.floor(rand() * 5)
                let size = 50 + Math.floor(rand() * 1150)
                let min = hasMin ? Math.floor(rand() * size / n * 1.4) : null
                let max = hasMax ? Math.floor(size / n * (0.5 + rand() * 2)) : null
                let raw = rand() < 0.15 ? evenBounds(n) : Array.from({ length: n - 1 }, () => rand() < 0.1 ? Math.round(rand()) : Math.round(rand() * 1000) / 1000).sort((a, b) => a - b)
                let info = { raw, size, min, max }
                let s = limitBounds(raw, size, min, max)
                hit('valid', isBounds(s, n), info)
                let s1 = limitBounds(s, size, min, max)
                hit('idem', s1.every((v, k) => Math.abs(v - s[k]) <= 1e-9), info)
                let isFit = (!hasMin || min * n <= size) && (!hasMax || max * n >= size) && (!hasMin || !hasMax || min <= max)
                if (isFit) {
                    nFit += 1
                    hit('fit', sizes(s, size).every((v) => (!hasMin || v >= min - 1e-6) && (!hasMax || v <= max + 1e-6)), info)
                }
                else if (!(hasMin && min * n === size)) {
                    //放不下: 末區起各給足最小(最小大於最大時亦以最小為準)或最大, 首區收其餘
                    let full = hasMin && (min * n > size || !hasMax || min > max) ? min : max
                    let left = size
                    let exp = Array.from({ length: n }, (v, k) => {
                        let q = k < n - 1 ? Math.min(full, left) : left
                        left -= q
                        return q
                    }).reverse()
                    hit('rest', sizes(s, size).every((v, k) => Math.abs(v - exp[k]) <= 1e-6), info)
                }
                //連續拖曳3次, 放得下時以limitBound與dragBound各驗, 放不下時以dragBound驗(停在原處)
                for (let fn of isFit ? [limitBound, dragBound] : [dragBound]) {
                    let given = raw
                    let shown = s
                    for (let j = 0; j < 3; j++) {
                        let kb = Math.floor(rand() * (n - 1))
                        let r = fn(shown, kb, rand() * 1.2 - 0.1, size, min, max)
                        given = moveBound(given, shown, kb, r, size, min, max)
                        let next = limitBounds(given, size, min, max)
                        hit('others', next.every((v, k) => k === kb || Math.abs(v - shown[k]) <= 1e-8), { ...info, shown, kb, r, next })
                        hit('self', Math.abs(next[kb] - r) <= 1e-8 && (isFit || Math.abs(r - shown[kb]) <= 1e-8), { ...info, shown, kb, r, next })
                        shown = next
                    }
                }
            }
            assert.deepStrictEqual(bad, { valid: 0, idem: 0, fit: 0, rest: 0, others: 0, self: 0 }, JSON.stringify(first))
            assert.ok(nFit > 40000 && (hasMin || hasMax ? nFit < 90000 : nFit === 100000), String(nFit)) //放得下與放不下者皆有足量
        })
    }

})
