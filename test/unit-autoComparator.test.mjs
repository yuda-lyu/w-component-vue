import assert from 'assert'
import autoComparator from '../src/js/autoComparator.mjs'


//autoComparator(a, b)之契約測試: 表格欄位排序用之自動轉型比較函數, 任意值輸入, 恆回數字(可直接交給Array.prototype.sort)
//
//行為表(判定依序, 「無效」依wsemi iser: null、undefined、''、NaN、空物件{}、空陣列[]):
//  C1 a與b皆無效                             -> 0
//  C2 僅a無效 / 僅b無效                       -> -1 / 1(無效者排前; 0、false、' '等非無效值不在此列)
//  C3 a與b皆為數字(wsemi isnum, 含數字字串)     -> 數值差a - b(數字字串經cdbl; Infinity經cdbl取Number.MAX_VALUE, 故同號Infinity相減為0而非NaN)
//  C4 a與b皆為非空字串(且非C3)                 -> 先比長度, 短者在前, 回傳長度差; 長度相同回傳a.localeCompare(b)
//  C5 其餘(數字對非數字字串、布林、函數、物件、Date、BigInt、Symbol等) -> 0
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
            assert.strictEqual(autoComparator('12px', '9'), 3) //'9'為數字字串但'12px'不是, 非C3; 皆為非空字串, 長度差4 - 1
            assert.strictEqual(autoComparator('abc', '12'), 1) //長度差3 - 2
        })

        it(`數字字串對非數字字串: 皆為非空字串, 走長度路徑(不是C5之0)`, function() { //格:C4
            assert.strictEqual(autoComparator('5', 'abc'), -2)
            assert.strictEqual(autoComparator('abc', '5'), 2)
            assert.strictEqual(autoComparator('1.5', '1.5x'), -1)
            assert.strictEqual(autoComparator('100', 'ab'), 1)
        })

    })

    describe(`C5 其餘回傳0`, function() {

        it(`數字(非字串)對字串回傳0`, function() { //格:C5
            assert.strictEqual(autoComparator(5, 'abc'), 0)
            assert.strictEqual(autoComparator('abc', 5), 0)
            assert.strictEqual(autoComparator(5, '5'), 0) //數字對其數字字串: 一方非字串, 不入C4; 一方非數字, 不入C3
            assert.strictEqual(autoComparator('5', 5), 0)
            assert.strictEqual(autoComparator(1.5, '1.5x'), 0)
        })

        it(`空白字串(非無效、非數字、非空字串之一側)對數字回傳0`, function() { //格:C5
            assert.strictEqual(autoComparator(' ', 5), 0)
            assert.strictEqual(autoComparator(5, ' '), 0)
        })

        it(`布林、函數、Symbol、BigInt、Date、非空物件與陣列、類別實例: 同型別之兩個不同值亦回傳0`, function() { //格:C5
            let cases = [
                [true, false],
                [false, true],
                [true, true],
                [() => 1, () => 2],
                [Symbol('a'), Symbol('b')],
                [1n, 2n],
                [new Date(0), new Date(1000)],
                [{ a: 1 }, { a: 2 }],
                [[0], [1]],
                [new Foo(1), new Foo(2)],
            ]
            for (let i = 0; i < cases.length; i++) {
                assert.strictEqual(autoComparator(cases[i][0], cases[i][1]), 0, `cases[${i}]`)
            }
        })

        it(`布林、BigInt、Date、物件對數字或字串回傳0(不被轉成數值或字串比較)`, function() { //格:C5
            assert.strictEqual(autoComparator(true, 1), 0)
            assert.strictEqual(autoComparator(1, true), 0)
            assert.strictEqual(autoComparator(true, 'abc'), 0)
            assert.strictEqual(autoComparator(1n, 2), 0)
            assert.strictEqual(autoComparator(2, 1n), 0)
            assert.strictEqual(autoComparator(new Date(5), 3), 0)
            assert.strictEqual(autoComparator({ a: 1 }, 'abc'), 0)
            assert.strictEqual(autoComparator('abc', [1]), 0)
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
