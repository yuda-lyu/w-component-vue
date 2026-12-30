import assert from 'assert'
import autoComparator from '../src/js/autoComparator.mjs'


//autoComparator(a, b)之契約測試: 表格欄位排序用之自動轉型比較函數, 任意值輸入, 恆回數字(可直接交給Array.prototype.sort)
//
//行為表: 先判定類別, 類別不同者依 無效 < 數字 < 字串 < 日期 < 其餘, 相同者依該類之規則
//  C1 無效(依wsemi iser: null、undefined、''、NaN、空物件{}、空陣列[]; 另含無效日期)彼此    -> 0
//  C2 僅a無效 / 僅b無效                       -> -1 / 1(無效者排前; 0、false、' '等非無效值不在此列)
//  C3 皆為數字(wsemi isnum含數字字串, 及BigInt) -> 依數值, 有限數之差為a - b; Infinity大於、-Infinity小於其他一切數值; 超出精確範圍之整數依完整位數, 超出Number範圍者亦同
//  C4 皆為非數字之字串                         -> 先比長度, 短者在前, 回傳長度差; 長度相同回傳a.localeCompare(b)
//  C5 皆為Date                                -> 依時刻
//  C6 皆為其餘(布林、函數、Symbol、非空物件與陣列) -> 0
//  C7 類別不同                                -> 依類別次序, -1 / 1
//  C8 任意三值之次序不互相矛盾(遞移)
//下列各案以註解「格:」標明所對應之格


//sign, 取正負號(localeCompare之回傳值大小與環境有關, 只比正負); +0使-0之正負號為0
let sign = (n) => Math.sign(n) + 0

//測試用之輸入值
class Foo {
    constructor(a) {
        this.a = a
    }
}
let mkRevoked = () => {
    let r = Proxy.revocable({}, {})
    r.revoke()
    return r.proxy
}

//無效值池(依wsemi iser)
let INVALID = [
    ['null', null],
    ['undefined', undefined],
    ['空字串', ''],
    ['NaN', NaN],
    ['空物件', {}],
    ['空陣列', []],
]

//有效值池(皆非iser所指之無效), 含易與無效混淆之值(0、false、空白字串、含一元素之陣列、非空物件)
let VALID = [
    ['0', 0],
    ['-0', -0],
    ['1', 1],
    ['-2.5', -2.5],
    ['Infinity', Infinity],
    ['字串0', '0'],
    ['數字字串12', '12'],
    ['字串a', 'a'],
    ['空白字串', ' '],
    ['中文', '中文'],
    ['false', false],
    ['true', true],
    ['[0]', [0]],
    ['{a:1}', { a: 1 }],
    ['函數', () => 1],
    ['Symbol', Symbol('s')],
    ['BigInt', 1n],
    ['Date', new Date(0)],
    ['類別實例', new Foo(1)],
]


describe(`autoComparator`, function() {

    describe(`C1 皆無效回傳0`, function() {

        it(`無效值池之全部配對(含同一值對自己)回傳0`, function() { //格:C1
            let n = 0
            for (let [la, a] of INVALID) {
                for (let [lb, b] of INVALID) {
                    assert.strictEqual(autoComparator(a, b), 0, `${la} vs ${lb}`)
                    n++
                }
            }
            assert.strictEqual(n, INVALID.length * INVALID.length)
        })

        it(`不給引數(皆undefined)回傳0`, function() { //格:C1
            assert.strictEqual(autoComparator(), 0)
        })

    })

    describe(`C2 僅一方無效, 無效者排前`, function() {

        it(`僅a無效回傳-1(無效值池 x 有效值池之全部配對)`, function() { //格:C2
            let n = 0
            for (let [la, a] of INVALID) {
                for (let [lb, b] of VALID) {
                    assert.strictEqual(autoComparator(a, b), -1, `${la} vs ${lb}`)
                    n++
                }
            }
            assert.strictEqual(n, INVALID.length * VALID.length)
        })

        it(`僅b無效回傳1(有效值池 x 無效值池之全部配對)`, function() { //格:C2
            let n = 0
            for (let [la, a] of VALID) {
                for (let [lb, b] of INVALID) {
                    assert.strictEqual(autoComparator(a, b), 1, `${la} vs ${lb}`)
                    n++
                }
            }
            assert.strictEqual(n, INVALID.length * VALID.length)
        })

        it(`0、false、空白字串不是無效值, 與null比較時排在null之後`, function() { //格:C2
            assert.strictEqual(autoComparator(null, 0), -1)
            assert.strictEqual(autoComparator(0, null), 1)
            assert.strictEqual(autoComparator(undefined, false), -1)
            assert.strictEqual(autoComparator(false, undefined), 1)
            assert.strictEqual(autoComparator('', ' '), -1)
            assert.strictEqual(autoComparator(' ', ''), 1)
        })

        it(`無效判定先於數字與字串比較: 無效值對數字或字串, 不因其可轉數值而被當成數字比較`, function() { //格:C2
            assert.strictEqual(autoComparator('', 5), -1) //Number('')為0, 若當數字比較會得-5
            assert.strictEqual(autoComparator(5, ''), 1)
            assert.strictEqual(autoComparator(null, -100), -1) //Number(null)為0, 若當數字比較會得100
            assert.strictEqual(autoComparator(-100, null), 1)
            assert.strictEqual(autoComparator([], 'a'), -1)
            assert.strictEqual(autoComparator('a', {}), 1)
        })

    })

    describe(`C3 皆為數字(含數字字串)比數值差`, function() {

        it(`數字對數字回傳a - b`, function() { //格:C3
            let cases = [
                [3, 1, 2],
                [1, 3, -2],
                [2, 2, 0],
                [0, 0, 0],
                [1.5, 0.5, 1],
                [-1, 1, -2],
                [-3, -5, 2],
                [0.5, 0.25, 0.25],
                [100, 2, 98],
            ]
            for (let [a, b, e] of cases) {
                assert.strictEqual(autoComparator(a, b), e, `${a} vs ${b}`)
            }
        })

        it(`0與-0視為相同(數值差為0; 結果可為-0, 其數值等於0, Array.sort亦視為相同)`, function() { //格:C3
            assert.ok(autoComparator(0, -0) === 0)
            assert.ok(autoComparator(-0, 0) === 0)
            assert.ok(autoComparator(-0, -0) === 0)
            assert.ok(autoComparator('0', -0) === 0)
        })

        it(`數字字串對數字字串, 以數值差比較而非字串比較(長度先決與字典序皆不適用)`, function() { //格:C3
            assert.strictEqual(autoComparator('100', '20'), 80) //若依長度先決會得1
            assert.strictEqual(autoComparator('2', '10'), -8) //若依長度先決會得-1
            assert.strictEqual(autoComparator('10', '9'), 1)
            assert.strictEqual(autoComparator('9', '10'), -1)
            assert.strictEqual(autoComparator('-3', '2'), -5)
            assert.strictEqual(autoComparator('1.5', '0.5'), 1)
            assert.strictEqual(autoComparator('7', '7'), 0)
            assert.strictEqual(autoComparator('7.0', '7'), 0)
            assert.strictEqual(autoComparator('007', '7'), 0)
        })

        it(`數字對數字字串、數字字串對數字(含前後空白之數字字串)`, function() { //格:C3
            assert.strictEqual(autoComparator(3, '1'), 2)
            assert.strictEqual(autoComparator('1', 3), -2)
            assert.strictEqual(autoComparator(' 5 ', 3), 2)
            assert.strictEqual(autoComparator(3, ' 5 '), -2)
            assert.strictEqual(autoComparator('12', 12), 0)
        })

        it(`Infinity: 與有限數比較時Infinity在後, 同號Infinity相等(回傳0而非NaN)`, function() { //格:C3
            assert.ok(autoComparator(Infinity, 1) > 0)
            assert.ok(autoComparator(1, Infinity) < 0)
            assert.ok(autoComparator(-Infinity, 1) < 0)
            assert.ok(autoComparator(1, -Infinity) > 0)
            assert.ok(autoComparator(Infinity, -Infinity) > 0)
            assert.ok(autoComparator(-Infinity, Infinity) < 0)
            assert.strictEqual(autoComparator(Infinity, Infinity), 0)
            assert.strictEqual(autoComparator(-Infinity, -Infinity), 0)
            assert.ok(autoComparator('Infinity', 5) > 0)
            assert.strictEqual(autoComparator('Infinity', Infinity), 0)
        })

        it(`數值比較結果恆為數字且非NaN`, function() { //格:C3
            let pool = [0, -0, 1, -1, 1.5, 1e21, -1e21, Infinity, -Infinity, '0', '10', '-10', ' 7 ', 'Infinity', '-Infinity']
            for (let a of pool) {
                for (let b of pool) {
                    let r = autoComparator(a, b)
                    assert.strictEqual(typeof r, 'number', `${String(a)} vs ${String(b)}`)
                    assert.ok(!Number.isNaN(r), `${String(a)} vs ${String(b)}不得為NaN`)
                }
            }
        })

    })

    describe(`C4 皆為非空字串先比長度再localeCompare`, function() {

        it(`長度不同: 回傳長度差(短者在前), 與字典序無關`, function() { //格:C4
            assert.strictEqual(autoComparator('a', 'bb'), -1)
            assert.strictEqual(autoComparator('bb', 'a'), 1)
            assert.strictEqual(autoComparator('ccc', 'a'), 2)
            assert.strictEqual(autoComparator('abc', 'de'), 1)
            assert.strictEqual(autoComparator('z', 'aaaa'), -3) //字典序z在a後, 但較短者在前
            assert.strictEqual(autoComparator('甲', '甲乙'), -1)
            assert.strictEqual(autoComparator('甲乙丙', '丁'), 2)
        })

        it(`長度相同: 回傳localeCompare之結果(取正負號, a在b前為負)`, function() { //格:C4
            assert.strictEqual(sign(autoComparator('a', 'b')), -1)
            assert.strictEqual(sign(autoComparator('b', 'a')), 1)
            assert.strictEqual(sign(autoComparator('abc', 'abd')), -1)
            assert.strictEqual(sign(autoComparator('abd', 'abc')), 1)
            assert.strictEqual(sign(autoComparator('aa', 'bb')), -1)
            assert.strictEqual(autoComparator('a', 'a'), 0)
            assert.strictEqual(autoComparator('abc', 'abc'), 0)
        })

        it(`長度相同時之回傳值即a.localeCompare(b)`, function() { //格:C4
            for (let [a, b] of [['abc', 'abd'], ['abd', 'abc'], ['b', 'a'], ['中文', '中國']]) {
                assert.strictEqual(autoComparator(a, b), a.localeCompare(b), `${a} vs ${b}`)
            }
        })

        it(`含非數字字元之字串(如'1a'、'12px')視為字串, 不當數字比較`, function() { //格:C4
            assert.strictEqual(sign(autoComparator('1a', '2b')), -1) //同長度, localeCompare
            assert.strictEqual(autoComparator('12px', '9kg'), 1) //長度差4 - 3
            assert.strictEqual(autoComparator('12px', '99999'), 1) //'99999'為數字, '12px'為字串
        })

    })

    describe(`C3 極大數與BigInt`, function() {

        it(`Infinity大於全部有限數, 含最大之有限數; -Infinity小於全部有限數`, function() { //格:C3
            assert.ok(autoComparator(Infinity, Number.MAX_VALUE) > 0)
            assert.ok(autoComparator(Number.MAX_VALUE, Infinity) < 0)
            assert.ok(autoComparator(-Infinity, -Number.MAX_VALUE) < 0)
            assert.ok(autoComparator(-Number.MAX_VALUE, -Infinity) > 0)
            assert.ok(autoComparator(Number.MAX_VALUE, -Number.MAX_VALUE) > 0)
        })

        it(`超出精確範圍之整數字串與BigInt依完整位數分辨先後`, function() { //格:C3
            let sorted = ['9007199254740993', '9007199254740992', 9007199254740995n, 9007199254740994, ' +9007199254740991 ']
            let r = sorted.slice().sort(autoComparator).map((v) => String(v).trim())
            assert.deepStrictEqual(r, ['+9007199254740991', '9007199254740992', '9007199254740993', '9007199254740994', '9007199254740995'])
            assert.strictEqual(sign(autoComparator('-9007199254740993', '-9007199254740992')), -1)
            assert.strictEqual(autoComparator('9007199254740993', 9007199254740993n), 0)
            assert.strictEqual(autoComparator(9007199254740993n, 9007199254740992n), 1)
            assert.strictEqual(autoComparator(9007199254740992n, 9007199254740993n), -1)
            assert.strictEqual(autoComparator('+9007199254740993', '9007199254740992'), 1)
            assert.strictEqual(autoComparator('1e21', 1e21), 0)
        })

        it(`BigInt依數值與數字、數字字串比較`, function() { //格:C3
            assert.strictEqual(autoComparator(1n, 2n), -1)
            assert.strictEqual(autoComparator(1n, 2), -1)
            assert.strictEqual(autoComparator('2.5', 1n), 1.5)
            assert.strictEqual(autoComparator(5n, '5'), 0)
            assert.strictEqual(sign(autoComparator(10n ** 400n, Number.MAX_VALUE)), 1)
        })

    })

    describe(`C3 超出Number範圍之數`, function() {

        let nine = '9'.repeat(400)

        it(`BigInt與數字字串依完整位數: 位數不同、末位不同、前導0、正負號與前後空白`, function() { //格:C3
            for (let [a, b, e] of [
                [10n ** 400n, 10n ** 400n + 1n, -1],
                [10n ** 401n, 10n ** 400n * 9n, 1],
                [nine, BigInt(nine), 0],
                [nine, nine.slice(1), 1],
                [`${nine}8`, `${nine}7`, 1],
                [`0000${nine}`, nine, 0],
                [` +${nine} `, nine, 0],
                [`-${nine}8`, `-${nine}7`, -1],
                [`-${nine}`, -(10n ** 400n), 1],
                [`-${nine}`, nine, -1],
                [`1${'0'.repeat(400)}`, 10n ** 400n, 0],
                [`0x${'f'.repeat(300)}`, 16n ** 300n - 1n, 0],
                [`0x${'f'.repeat(300)}`, 16n ** 300n, -1],
            ]) {
                assert.strictEqual(sign(autoComparator(a, b)), e, `${String(a).slice(0, 8)} vs ${String(b).slice(0, 8)}`)
                assert.strictEqual(sign(autoComparator(b, a)), 0 - e)
            }
        })

        it(`帶小數點與指數之數字字串依其數值, 與整數可互相比較`, function() { //格:C3
            let sorted = ['1e309', '1.5e309', 2n * 10n ** 309n, `${nine}.5`, 10n ** 400n, '1.00001e400', '123.45e399', '.2e402', '1e999', '1e99999999999999999999']
            for (let i = 0; i < sorted.length; i++) {
                for (let j = 0; j < sorted.length; j++) {
                    assert.strictEqual(autoComparator(sorted[i], sorted[j]), Math.sign(i - j), `${i} vs ${j}`)
                }
            }
            assert.strictEqual(autoComparator('1e400', 10n ** 400n), 0)
            assert.strictEqual(autoComparator('0.001E+403', 10n ** 400n), 0)
            assert.strictEqual(autoComparator('10e399', '1e400'), 0) //有效位數不同而數值相同, 兩個方向皆為相同
            assert.strictEqual(autoComparator('1e400', '10e399'), 0)
            assert.strictEqual(autoComparator('-1e400', '-1e401'), 1)
        })

        it(`Infinity大於、-Infinity小於其他一切數值, 含超出Number範圍者`, function() { //格:C3
            let others = [0, -5, Number.MAX_VALUE, -Number.MAX_VALUE, 10n ** 400n, -(10n ** 400n), nine, `-${nine}`, '1e999', '-1e999']
            for (let v of others) {
                for (let inf of [Infinity, 'Infinity', ' +Infinity ']) {
                    assert.strictEqual(sign(autoComparator(inf, v)), 1, String(v).slice(0, 8))
                    assert.strictEqual(sign(autoComparator(v, inf)), -1, String(v).slice(0, 8))
                }
                for (let inf of [-Infinity, '-Infinity']) {
                    assert.strictEqual(sign(autoComparator(inf, v)), -1, String(v).slice(0, 8))
                    assert.strictEqual(sign(autoComparator(v, inf)), 1, String(v).slice(0, 8))
                }
            }
            assert.strictEqual(autoComparator('+Infinity', Infinity), 0)
        })

        it(`隨機之BigInt、超長數字字串、Infinity與一般數值混合: 與逐位比較之參考解一致, 且反對稱、遞移`, function() { //格:C3、C8

            //rnd, 固定種子
            let seed = 20261231
            let rnd = (n) => {
                seed = (seed * 1103515245 + 12345) % 2147483648
                return Math.floor(seed / 2147483648 * n)
            }

            //ref, 參考解: 各值於產生時即記下正負號與「去前導0之整數位、兩位小數」, 逐字元比較, 不轉為數字; inf為無限大
            let refAbs = (a, b) => {
                if (a.inf || b.inf) {
                    return Number(a.inf) - Number(b.inf)
                }
                if (a.int.length !== b.int.length) {
                    return Math.sign(a.int.length - b.int.length)
                }
                let sa = a.int + a.frac
                let sb = b.int + b.frac
                for (let i = 0; i < sa.length; i++) {
                    if (sa[i] !== sb[i]) {
                        return '0123456789'.indexOf(sa[i]) < '0123456789'.indexOf(sb[i]) ? -1 : 1
                    }
                }
                return 0
            }
            let ref = (a, b) => {
                if (a.neg !== b.neg) {
                    return a.neg ? -1 : 1
                }
                return a.neg ? refAbs(b, a) : refAbs(a, b)
            }

            //gen, 位數分佈涵蓋精確範圍內、超出精確範圍、超出Number範圍; 一半由前一個大數改動一位而得, 使前段相同
            let last = null
            let digits = () => {
                let n = [3, 17, 25, 309, 310, 400][rnd(6)]
                return String(1 + rnd(9)) + Array.from({ length: n - 1 }, () => String(rnd(10))).join('')
            }
            let gen = () => {
                let k = rnd(8)
                let neg = rnd(2) === 1
                if (k === 0) {
                    return { v: [neg ? -Infinity : Infinity, neg ? '-Infinity' : 'Infinity'][rnd(2)], neg, inf: true }
                }
                if (k === 1) {
                    let i = 1 + rnd(1000)
                    let f = rnd(4)
                    let v = (neg ? -1 : 1) * (i + f / 4)
                    return { v: [v, String(v)][rnd(2)], neg, inf: false, int: String(i), frac: ['00', '25', '50', '75'][f] }
                }
                let int = digits()
                if (last !== null && rnd(2) === 1) {
                    let at = 1 + rnd(last.length - 1)
                    int = last.slice(0, at) + String(rnd(10)) + last.slice(at + 1)
                }
                last = int
                let s = (neg ? '-' : ['', '+'][rnd(2)]) + '0'.repeat(rnd(3)) + int
                return { v: [BigInt((neg ? '-' : '') + int), s, ` ${s} `][rnd(3)], neg, inf: false, int, frac: '00' }
            }

            let nHuge = 0
            let nSame = 0
            for (let r = 0; r < 12; r++) {
                let pool = Array.from({ length: 30 }, gen)
                pool.push({ ...pool[0] }, { ...pool[1] })
                let m = pool.map((a) => pool.map((b) => sign(autoComparator(a.v, b.v))))
                for (let i = 0; i < pool.length; i++) {
                    for (let j = 0; j < pool.length; j++) {
                        let [a, b] = [pool[i], pool[j]]
                        assert.strictEqual(m[i][j], ref(a, b), `第${r}輪: ${String(a.v)} vs ${String(b.v)}`)
                        assert.strictEqual(m[i][j], 0 - m[j][i], '反對稱')
                        nHuge += (!a.inf && !b.inf && a.int.length > 309 && b.int.length > 309) ? 1 : 0
                        nSame += (i !== j && m[i][j] === 0) ? 1 : 0
                        for (let k = 0; k < pool.length; k++) {
                            if (m[i][j] <= 0 && m[j][k] <= 0) {
                                assert.ok(m[i][k] <= 0, '遞移')
                            }
                        }
                    }
                }
            }
            assert.ok(nHuge > 500 && nSame > 20, `前提: ${nHuge}, ${nSame}`)
        })

        it(`位數極多而含連續0之字串: 耗時不隨位數平方成長`, function() { //格:C3
            let s = `1${'0'.repeat(200000)}1`
            let t = performance.now()
            for (let i = 0; i < 10; i++) {
                assert.strictEqual(autoComparator(s, s), 0)
            }
            assert.ok(performance.now() - t < 2000, `耗時${performance.now() - t}ms`) //平方成長者為數十秒
        })

    })

    describe(`C5 日期依時刻`, function() {

        it(`依時刻先後, 差為毫秒數; 同一時刻為0`, function() { //格:C5
            assert.strictEqual(autoComparator(new Date(0), new Date(1000)), -1000)
            assert.strictEqual(autoComparator(new Date(1000), new Date(0)), 1000)
            assert.strictEqual(autoComparator(new Date(5), new Date(5)), 0)
            let ds = [new Date('2026-03-01T00:00:00Z'), new Date('2025-12-31T00:00:00Z'), new Date('2026-01-02T00:00:00Z')]
            assert.deepStrictEqual(ds.slice().sort(autoComparator).map((d) => d.toISOString().slice(0, 10)), ['2025-12-31', '2026-01-02', '2026-03-01'])
        })

        it(`無效日期視為無效: 排在有效值之前, 與null相同`, function() { //格:C1、C2
            let bad = new Date('x')
            assert.strictEqual(autoComparator(bad, null), 0)
            assert.strictEqual(autoComparator(bad, new Date(0)), -1)
            assert.strictEqual(autoComparator(new Date(0), bad), 1)
            assert.strictEqual(autoComparator(bad, 0), -1)
        })

    })

    describe(`C6 皆為其餘型別回傳0`, function() {

        it(`布林、函數、Symbol、非空物件與陣列、類別實例: 兩個不同值亦回傳0`, function() { //格:C6
            let cases = [
                [true, false],
                [false, true],
                [true, true],
                [() => 1, () => 2],
                [Symbol('a'), Symbol('b')],
                [{ a: 1 }, { a: 2 }],
                [[0], [1]],
                [new Foo(1), new Foo(2)],
                [true, { a: 1 }],
            ]
            for (let i = 0; i < cases.length; i++) {
                assert.strictEqual(autoComparator(cases[i][0], cases[i][1]), 0, `cases[${i}]`)
            }
        })

    })

    describe(`C7 類別不同者依類別次序`, function() {

        it(`數字(含數字字串) < 非數字字串 < 日期 < 其餘, 兩向皆成立`, function() { //格:C7
            let groups = [
                [5, '5', 1e21, Infinity, 7n],
                ['abc', ' ', '1.5x'],
                [new Date(0), new Date(9e12)],
                [true, false, { a: 1 }, [1], () => 1, Symbol('s')],
            ]
            for (let i = 0; i < groups.length; i++) {
                for (let j = i + 1; j < groups.length; j++) {
                    for (let a of groups[i]) {
                        for (let b of groups[j]) {
                            assert.strictEqual(autoComparator(a, b), -1, `${String(a)} vs ${String(b)}`)
                            assert.strictEqual(autoComparator(b, a), 1, `${String(b)} vs ${String(a)}`)
                        }
                    }
                }
            }
        })

        it(`數字對其數字字串為相同`, function() { //格:C3
            assert.strictEqual(autoComparator(5, '5'), 0)
            assert.strictEqual(autoComparator('5', 5), 0)
        })

    })

    describe(`C8 次序不互相矛盾`, function() {

        it(`混合型別之輸入池: 任意三值滿足遞移, 且相同者對第三值之次序一致`, function() { //格:C8
            let pool = INVALID.concat(VALID).map((x) => x[1]).concat([
                '10', '9', '0.0001', '100', 'b', 'ab', '12px', Number.MAX_VALUE, -Infinity, '1e400', '9007199254740993', '9007199254740992', 9007199254740992, 2n ** 64n,
                new Date(1000), new Date('x'),
            ])
            assert.ok(pool.length >= 35, '前提: 輸入池足量')
            let n = 0
            for (let a of pool) {
                for (let b of pool) {
                    let ab = sign(autoComparator(a, b))
                    assert.strictEqual(ab, 0 - sign(autoComparator(b, a)), `反對稱: ${String(a)} vs ${String(b)}`)
                    for (let d of pool) {
                        let bd = sign(autoComparator(b, d))
                        let ad = sign(autoComparator(a, d))
                        if (ab === 0) {
                            assert.strictEqual(ad, bd, `相同者一致: ${String(a)}, ${String(b)}, ${String(d)}`)
                        }
                        else if (ab === bd) {
                            assert.strictEqual(ad, ab, `遞移: ${String(a)}, ${String(b)}, ${String(d)}`)
                        }
                        n++
                    }
                }
            }
            assert.strictEqual(n, pool.length ** 3)
        })

        it(`排序結果與輸入次序無關: 相異之混合值以不同次序輸入, 結果相同`, function() { //格:C8
            let sorted = [null, -Infinity, '-3', 0, '0.5', 2, '10', 100n, Infinity, 'a', 'b', 'aa', 'abc', new Date(0), new Date(1), true]
            for (let k = 1; k < sorted.length; k++) {
                //以質數步距重排
                let arr = sorted.map((_, i) => sorted[(i * 7 + k) % sorted.length])
                let r = arr.sort(autoComparator)
                for (let i = 0; i < sorted.length; i++) {
                    assert.ok(r[i] === sorted[i], `k=${k}, i=${i}`)
                }
            }
        })

    })

    describe(`不拋錯、恆回數字、可作為排序比較函數`, function() {

        it(`各型別之輸入池逐對: 不拋錯且回傳型別恆為數字`, function() { //格:C1～C5
            let pool = INVALID.concat(VALID)
            pool.push(['已撤銷之Proxy', mkRevoked()])
            assert.ok(pool.length >= 25, '前提: 輸入池足量')
            for (let [la, a] of pool) {
                for (let [lb, b] of pool) {
                    let r
                    assert.doesNotThrow(() => {
                        r = autoComparator(a, b)
                    }, `${la} vs ${lb}`)
                    assert.strictEqual(typeof r, 'number', `${la} vs ${lb}`)
                }
            }
        })

        it(`反對稱與反身: 規格明定之值對(無效、數字、非空字串)滿足sign(f(a,b)) === -sign(f(b,a))且f(a,a) === 0`, function() { //格:C1～C4
            let pool = [null, undefined, '', NaN, {}, [], 0, -0, 1, -1.5, 100, '0', '9', '10', '-3', ' 7 ', Infinity, -Infinity, 'a', 'b', 'aa', 'ab', 'ccc', '甲', '甲乙', 'abc', '1a']
            for (let a of pool) {
                assert.ok(autoComparator(a, a) === 0, `f(a, a), a=${String(a)}`) //-0 === 0
                for (let b of pool) {
                    let ab = autoComparator(a, b)
                    let ba = autoComparator(b, a)
                    assert.strictEqual(sign(ab), 0 - sign(ba), `${String(a)} vs ${String(b)}`)
                }
            }
        })

        it(`Array.sort: 無效值在前(無效值間保持原序), 其後數字與數字字串依數值升冪`, function() { //格:C1～C3
            //undefined不放入: Array.prototype.sort固定把undefined排在最後且不呼叫比較函數
            let arr = ['10', 9, null, '2', '', 100, '1', NaN, 0, -5, '-5.5']
            let sorted = arr.slice().sort(autoComparator)
            assert.deepStrictEqual(sorted, [null, '', NaN, '-5.5', -5, 0, '1', '2', 9, '10', 100])
            assert.deepStrictEqual(arr, ['10', 9, null, '2', '', 100, '1', NaN, 0, -5, '-5.5'], '輸入陣列為原值')
        })

        it(`Array.sort: 非空非數字字串依長度再依字典序升冪`, function() { //格:C4
            let arr = ['bb', 'a', 'ccc', 'aa', 'b', 'abc', '甲乙', '甲']
            let sorted = arr.slice().sort(autoComparator)
            assert.deepStrictEqual(sorted.map((s) => s.length), [1, 1, 1, 2, 2, 2, 3, 3])
            assert.strictEqual(sorted.indexOf('a') < sorted.indexOf('b'), true)
            assert.strictEqual(sorted.indexOf('aa') < sorted.indexOf('bb'), true)
            assert.strictEqual(sorted.indexOf('abc') < sorted.indexOf('ccc'), true)
        })

        it(`Array.sort: 以列物件之欄位排序(降冪以負號反轉)`, function() { //格:C2～C3
            let rows = [{ n: '10' }, { n: 2 }, { n: null }, { n: '3' }, { n: '' }]
            let asc = rows.slice().sort((x, y) => autoComparator(x.n, y.n)).map((r) => r.n)
            assert.deepStrictEqual(asc, [null, '', 2, '3', '10'])
            let desc = rows.slice().sort((x, y) => -autoComparator(x.n, y.n)).map((r) => r.n)
            assert.deepStrictEqual(desc, ['10', '3', 2, null, ''])
        })

    })

})
