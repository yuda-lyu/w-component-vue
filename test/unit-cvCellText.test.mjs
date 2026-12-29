import assert from 'assert'
import cvCellText from '../src/js/cvCellText.mjs'


//cvCellText(v)之契約測試: 表格儲存格值轉顯示字串, 任意值輸入, 恆回字串且不拋錯
//
//行為表(判定依序):
//  T1 null、undefined                                   -> ''
//  T2 字串(wsemi isstr)                                  -> 經wsemi cstr, 原字串(含''與空白, 不trim)
//  T3 數字(wsemi isnum, 含Infinity)、BigInt與NaN         -> 即String(數字); Infinity為'Infinity'、NaN為'NaN'(JSON.stringify皆會得'null'), 123n為'123'
//  T4 其他                                               -> JSON.stringify之結果(物件與陣列內之NaN依其規則得null)
//  T5 其他, 但JSON.stringify結果非字串(函數、Symbol得undefined) -> ''
//  T6 其他, 但JSON.stringify拋錯(循環參照、內含BigInt、toJSON或getter拋錯、已撤銷之Proxy) -> ''
//  T7 恆回字串、不拋錯、不改動輸入
//下列各案以註解「格:」標明所對應之格


//測試用之輸入值
class Foo {
    constructor(a) {
        this.a = a
    }
}
let mkCircularObj = () => {
    let o = { a: 1 }
    o.self = o
    return o
}
let mkCircularArr = () => {
    let a = [1]
    a.push(a)
    return a
}
let mkRevoked = () => {
    let r = Proxy.revocable({}, {})
    r.revoke()
    return r.proxy
}


describe(`cvCellText`, function() {

    describe(`T1 null與undefined`, function() {

        it(`null回傳空字串`, function() { //格:T1
            assert.strictEqual(cvCellText(null), '')
        })

        it(`undefined回傳空字串(含不給引數)`, function() { //格:T1
            assert.strictEqual(cvCellText(undefined), '')
            assert.strictEqual(cvCellText(), '')
        })

    })

    describe(`T2 字串`, function() {

        it(`字串原樣回傳(含中文、空字串、空白、換行、數字字串)`, function() { //格:T2
            let cases = ['abc', '中文字', '', ' ', '  a  ', '\n', '\t', '12', '-1.50', '0x10', 'null', 'undefined', '"q"', '{"a":1}', '[1,2]', 'Infinity']
            for (let v of cases) {
                assert.strictEqual(cvCellText(v), v, `輸入: ${JSON.stringify(v)}`)
            }
        })

        it(`字串不被JSON化(不加引號)、不trim`, function() { //格:T2
            assert.strictEqual(cvCellText('a'), 'a') //JSON.stringify('a')為'"a"'
            assert.strictEqual(cvCellText(' a '), ' a ')
        })

    })

    describe(`T3 數字`, function() {

        it(`一般數字以十進位字串回傳`, function() { //格:T3
            let cases = [
                [0, '0'],
                [1, '1'],
                [-3, '-3'],
                [12, '12'],
                [1.5, '1.5'],
                [-0.25, '-0.25'],
                [100, '100'],
                [1e21, '1e+21'],
                [1e-7, '1e-7'],
                [Number.MAX_SAFE_INTEGER, '9007199254740991'],
            ]
            for (let [v, e] of cases) {
                assert.strictEqual(cvCellText(v), e, `輸入: ${e}`)
            }
        })

        it(`-0回傳'0'`, function() { //格:T3
            assert.strictEqual(cvCellText(-0), '0')
        })

        it(`Infinity與-Infinity回傳'Infinity'與'-Infinity'(不是JSON.stringify之'null')`, function() { //格:T3
            assert.strictEqual(cvCellText(Infinity), 'Infinity')
            assert.strictEqual(cvCellText(-Infinity), '-Infinity')
            assert.strictEqual(JSON.stringify(Infinity), 'null', '前提: JSON.stringify(Infinity)為null, 兩條路徑結果不同')
        })

        it(`NaN回傳'NaN'(不是JSON.stringify之'null'), 字串'NaN'原樣回傳`, function() { //格:T3
            assert.strictEqual(cvCellText(NaN), 'NaN')
            assert.strictEqual(cvCellText(0 / 0), 'NaN')
            assert.strictEqual(cvCellText('NaN'), 'NaN')
            assert.strictEqual(JSON.stringify(NaN), 'null', '前提: JSON.stringify(NaN)為null, 兩條路徑結果不同')
        })

        it(`BigInt回傳其十進位數字, 不失去位數`, function() { //格:T3
            assert.strictEqual(cvCellText(123n), '123')
            assert.strictEqual(cvCellText(0n), '0')
            assert.strictEqual(cvCellText(-5n), '-5')
            assert.strictEqual(cvCellText(12345678901234567890n), '12345678901234567890')
        })

    })

    describe(`T4 其餘以JSON.stringify轉字串`, function() {

        it(`物件與陣列`, function() { //格:T4
            assert.strictEqual(cvCellText({ a: 1 }), '{"a":1}')
            assert.strictEqual(cvCellText({}), '{}')
            assert.strictEqual(cvCellText([]), '[]')
            assert.strictEqual(cvCellText([1, 'b', null]), '[1,"b",null]')
            assert.strictEqual(cvCellText({ a: { b: [1, { c: '中' }] } }), '{"a":{"b":[1,{"c":"中"}]}}')
        })

        it(`布林`, function() { //格:T4
            assert.strictEqual(cvCellText(true), 'true')
            assert.strictEqual(cvCellText(false), 'false')
        })

        it(`物件與陣列內之NaN依JSON.stringify得null, 包裝物件Object(NaN)亦同`, function() { //格:T4
            assert.strictEqual(cvCellText({ a: NaN }), '{"a":null}')
            assert.strictEqual(cvCellText([NaN, 1]), '[null,1]')
            assert.strictEqual(cvCellText(Object(NaN)), 'null') //isnan只收原始值
        })

        it(`Date得帶引號之ISO字串`, function() { //格:T4
            assert.strictEqual(cvCellText(new Date(0)), '"1970-01-01T00:00:00.000Z"')
        })

        it(`Map與Set得'{}'、類別實例得其自有屬性`, function() { //格:T4
            assert.strictEqual(cvCellText(new Map([[1, 2]])), '{}')
            assert.strictEqual(cvCellText(new Set([1])), '{}')
            assert.strictEqual(cvCellText(new Foo(7)), '{"a":7}')
        })

        it(`值為undefined、函數之成員於物件中省略, 於陣列中為null(JSON.stringify規則)`, function() { //格:T4
            assert.strictEqual(cvCellText({ a: undefined, b: () => 1, c: 2 }), '{"c":2}')
            assert.strictEqual(cvCellText([undefined, () => 1, 2]), '[null,null,2]')
        })

        it(`toJSON回傳字串者以其結果轉字串`, function() { //格:T4
            assert.strictEqual(cvCellText({ toJSON: () => 'x' }), '"x"')
        })

        it(`包裝物件new String與new Number不屬字串與數字(isstr、isnum只收原始值), 以JSON.stringify轉字串`, function() { //格:T4
            assert.strictEqual(cvCellText(Object('a')), '"a"') //Object('a')為String包裝物件
            assert.strictEqual(cvCellText(Object(5)), '5') //Object(5)為Number包裝物件
        })

    })

    describe(`T5 JSON.stringify結果非字串回傳空字串`, function() {

        it(`函數、箭頭函數、類別、async函數回傳空字串`, function() { //格:T5
            assert.strictEqual(JSON.stringify(function() {}), undefined, '前提: JSON.stringify(函數)為undefined')
            assert.strictEqual(cvCellText(function() {}), '')
            assert.strictEqual(cvCellText(() => 1), '')
            assert.strictEqual(cvCellText(Foo), '')
            assert.strictEqual(cvCellText(async () => 1), '')
        })

        it(`Symbol回傳空字串(含註冊之Symbol)`, function() { //格:T5
            assert.strictEqual(JSON.stringify(Symbol('s')), undefined, '前提: JSON.stringify(Symbol)為undefined')
            assert.strictEqual(cvCellText(Symbol('s')), '')
            assert.strictEqual(cvCellText(Symbol('')), '')
            assert.strictEqual(cvCellText(Symbol.for('k')), '')
        })

        it(`toJSON回傳undefined或函數者回傳空字串`, function() { //格:T5
            assert.strictEqual(cvCellText({ toJSON: () => undefined }), '')
            assert.strictEqual(cvCellText({ toJSON: () => () => 1 }), '')
        })

    })

    describe(`T6 JSON.stringify拋錯回傳空字串`, function() {

        it(`循環參照(物件與陣列)回傳空字串`, function() { //格:T6
            assert.throws(() => JSON.stringify(mkCircularObj()), TypeError, '前提: 循環參照使JSON.stringify拋錯')
            assert.strictEqual(cvCellText(mkCircularObj()), '')
            assert.strictEqual(cvCellText(mkCircularArr()), '')
            assert.strictEqual(cvCellText({ x: { y: mkCircularObj() } }), '')
        })

        it(`內含BigInt之物件與陣列使JSON.stringify拋錯, 回傳空字串`, function() { //格:T6
            assert.throws(() => JSON.stringify([1n]), TypeError, '前提: JSON.stringify(內含BigInt)拋錯')
            assert.strictEqual(cvCellText({ a: 1n }), '')
            assert.strictEqual(cvCellText([1n]), '')
        })

        it(`toJSON或getter拋錯者回傳空字串`, function() { //格:T6
            let oToJson = {
                toJSON: () => {
                    throw new Error('boom')
                },
            }
            let oGetter = {
                get a() {
                    throw new Error('boom')
                },
            }
            assert.strictEqual(cvCellText(oToJson), '')
            assert.strictEqual(cvCellText(oGetter), '')
        })

        it(`已撤銷之Proxy回傳空字串`, function() { //格:T6
            assert.strictEqual(cvCellText(mkRevoked()), '')
        })

    })

    describe(`T7 恆回字串、不拋錯、不改動輸入`, function() {

        it(`各型別之輸入池逐一: 回傳型別恆為字串且不拋錯`, function() { //格:T7
            let pool = [
                null, undefined, '', ' ', 'a', '12', 0, -0, 1.5, NaN, Infinity, -Infinity, 1e21,
                true, false, 1n, Symbol('s'), () => 1, function() {}, Foo, {}, [], { a: 1 }, [1, [2]],
                new Date(0), new Map(), new Set(), new Foo(1), Object('a'), Object(1), /x/, new Error('e'),
                mkCircularObj(), mkCircularArr(), mkRevoked(), { toJSON: () => undefined }, Object.create(null),
            ]
            assert.ok(pool.length >= 30, '前提: 輸入池足量')
            for (let i = 0; i < pool.length; i++) {
                let r
                assert.doesNotThrow(() => {
                    r = cvCellText(pool[i])
                }, `pool[${i}]不應拋錯`)
                assert.strictEqual(typeof r, 'string', `pool[${i}]回傳型別須為字串`)
            }
        })

        it(`不改動輸入之物件與陣列`, function() { //格:T7
            let o = { a: 1, b: [1, 2, { c: 3 }], d: { e: null } }
            let snapshot = JSON.stringify(o)
            let r = cvCellText(o)
            assert.strictEqual(r, snapshot)
            assert.strictEqual(JSON.stringify(o), snapshot)
        })

    })

})
