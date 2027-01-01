import assert from 'assert'
import verifyInputValue from '../src/js/verifyInputValue.mjs'


//unit-verifyInputValue: 輸入框值檢測(WTextCore、WTextIntCore共用)之契約(規則帳本七)
//  期望值為改前所用之wsemi `verifyValue`(1.9.107)之行為, 寫死於下表, 不在執行期依賴舊檔
//  格內: V=舊版與新版皆有效(value為輸入值本身、errmsg為''); .=舊版與新版皆無效(value與errmsg依type);
//        S=刻意不同: 舊版有效、新版無效(判定變嚴, README〈Breaking changes〉), 無效時之value與errmsg同舊版之無效結果


//欄: 各type
let TYPES = ['any', 'isstr', 'isnum', 'isp0num', 'isn0num', 'isint', 'ispint', 'isp0int', 'isnint', 'isn0int']


//各type無效時之取值與訊息(舊版同)
let INVALID = {
    any: ['', '需要為字串或數字'],
    isstr: ['', '需要為字串'],
    isnum: [0, '需要為數字'],
    isp0num: [0, '需要為含0的正浮點數'],
    isn0num: [0, '需要為含0的負浮點數'],
    isint: [0, '需要為整數'],
    ispint: [0, '需要為不含0正整數'],
    isp0int: [0, '需要為含0正整數'],
    isnint: [0, '需要為不含0負整數'],
    isn0int: [0, '需要為含0負整數'],
}


//列: [標籤, 輸入值, 各type之格(順序同TYPES)]
let TABLE = [
    //數值
    ['0', 0, 'V.VVVV.V.V'],
    ['-0', -0, 'V.VVVV.V.V'],
    ['1', 1, 'V.VV.VVV..'],
    ['-1', -1, 'V.V.VV..VV'],
    ['12.34', 12.34, 'V.VV......'],
    ['-12.34', -12.34, 'V.V.V.....'],
    ['5e-324', 5e-324, 'V.VV......'],
    ['安全整數上限', 9007199254740991, 'V.VV.VVV..'],
    ['安全整數下限', -9007199254740991, 'V.V.VV..VV'],
    ['超出安全整數(正)', 9007199254740992, 'V.VV.SSS..'],
    ['超出安全整數(負)', -9007199254740992, 'V.V.VS..SS'],
    ['1e21', 1e21, 'V.VV.SSS..'],
    ['NaN', NaN, '..........'],
    ['Infinity', Infinity, 'S.SS.SSS..'],
    ['-Infinity', -Infinity, 'S.S.SS..SS'],

    //字串
    ['空字串', '', 'VV........'],
    ['純空白', ' ', 'VV........'],
    [`'0'`, '0', 'VVVVVV.V.V'],
    [`'-0'`, '-0', 'VVVVVV.V.V'],
    [`'12'`, '12', 'VVVV.VVV..'],
    [`' 12 '`, ' 12 ', 'VVVV.VVV..'],
    [`'+5'`, '+5', 'VVVV.VVV..'],
    [`'-1'`, '-1', 'VVV.VV..VV'],
    [`'12.34'`, '12.34', 'VVVV......'],
    [`'-12.34'`, '-12.34', 'VVV.V.....'],
    [`'.5'`, '.5', 'VVVV......'],
    [`'5.'`, '5.', 'VVVV.VVV..'],
    [`'00012'`, '00012', 'VVVV.VVV..'],
    [`'1e3'`, '1e3', 'VVVV.VVV..'],
    [`'1.0'`, '1.0', 'VVVV.VVV..'],
    [`前後不換行空白之'12'`, ' 12 ', 'VVVV.VVV..'],
    [`前後換行與定位之'12'`, '\n12\t', 'VVVV.VVV..'],
    [`'9007199254740991'`, '9007199254740991', 'VVVV.VVV..'],
    [`'12abc'`, '12abc', 'VV........'],
    [`'abc'`, 'abc', 'VV........'],
    [`'-'`, '-', 'VV........'],
    [`'+'`, '+', 'VV........'],
    [`'1_000'`, '1_000', 'VV........'],
    [`全形'１２'`, '１２', 'VV........'],
    [`'NaN'`, 'NaN', 'VV........'],
    [`'-0x10'`, '-0x10', 'VV........'],

    //字串, 判定變嚴者
    [`'0x10'`, '0x10', 'VVSS.SSS..'],
    [`'0X1A'`, '0X1A', 'VVSS.SSS..'],
    [`'0b11'`, '0b11', 'VVSS.SSS..'],
    [`'0o7'`, '0o7', 'VVSS.SSS..'],
    [`'Infinity'`, 'Infinity', 'VVSS.SSS..'],
    [`'+Infinity'`, '+Infinity', 'VVSS.SSS..'],
    [`'-Infinity'`, '-Infinity', 'VVS.SS..SS'],
    [`'1e400'`, '1e400', 'VVSS.SSS..'],
    [`'-1e400'`, '-1e400', 'VVS.SS..SS'],
    [`'1e-400'`, '1e-400', 'VVSSSS.S.S'],
    [`'-1e-400'`, '-1e-400', 'VVSSSS.S.S'],
    [`'9007199254740993'`, '9007199254740993', 'VVVV.SSS..'],
    [`'-9007199254740993'`, '-9007199254740993', 'VVV.VS..SS'],
    [`'1e21'`, '1e21', 'VVVV.SSS..'],
    [`'12.0000000000000000001'`, '12.0000000000000000001', 'VVVV.SSS..'],

    //非字串非數值
    ['true', true, '..........'],
    ['false', false, '..........'],
    ['null', null, '..........'],
    ['undefined', undefined, '..........'],
    ['空陣列', [], '..........'],
    ['陣列', [1], '..........'],
    ['物件', {}, '..........'],
    ['Number包裝物件', new Number(1), '..........'], //eslint-disable-line no-new-wrappers
    ['String包裝物件', new String('a'), '..........'], //eslint-disable-line no-new-wrappers
    ['BigInt', BigInt(10), '..........'],
    ['Symbol', Symbol('s'), '..........'],
    ['函數', () => 1, '..........'],
]


//cellsOf, 取某type各格屬於kinds者之[標籤, 輸入值]
let cellsOf = (type, kinds) => {
    let i = TYPES.indexOf(type)
    return TABLE.filter((row) => kinds.includes(row[2][i])).map((row) => [row[0], row[1]])
}


describe('verifyInputValue', function() {

    it('期望值表之每一列恰有各type一格且只含V、.、S', function() {
        for (let row of TABLE) {
            assert.strictEqual(row[2].length, TYPES.length, row[0])
            assert.ok(/^[V.S]+$/.test(row[2]), row[0])
        }
        assert.deepStrictEqual(Object.keys(INVALID), TYPES)
    })

    for (let type of TYPES) {

        describe(`type='${type}'`, function() {

            it('與舊版相同之有效格: value為輸入值本身(型別不變)、err為false、errmsg為空字串', function() {
                let cells = cellsOf(type, ['V'])
                assert.ok(cells.length > 0)
                for (let [label, v] of cells) {
                    assert.deepStrictEqual(verifyInputValue(v, type), { value: v, err: false, errmsg: '' }, `${type} ${label}`)
                }
            })

            it('與舊版相同之無效格: value與errmsg同舊版', function() {
                let [value, errmsg] = INVALID[type]
                let cells = cellsOf(type, ['.'])
                assert.ok(cells.length > 0)
                for (let [label, v] of cells) {
                    assert.deepStrictEqual(verifyInputValue(v, type), { value, err: true, errmsg }, `${type} ${label}`)
                }
            })

            //isstr只收字串, 無變嚴之格
            if (type !== 'isstr') {
                it('刻意不同(判定變嚴): 舊版有效者改為無效, value與errmsg為該type之無效結果', function() {
                    let [value, errmsg] = INVALID[type]
                    let cells = cellsOf(type, ['S'])
                    assert.ok(cells.length > 0)
                    for (let [label, v] of cells) {
                        assert.deepStrictEqual(verifyInputValue(v, type), { value, err: true, errmsg }, `${type} ${label}`)
                    }
                })
            }

        })

    }

    it('未列之type(含Object原型之鍵、非字串): value為null, 訊息為需要指定驗證類型', function() {
        let types = ['', 'isfun', 'xxx', 'ISNUM', undefined, null, 'toString', '__proto__', 'constructor', 'hasOwnProperty', new String('isnum')] //eslint-disable-line no-new-wrappers
        for (let type of types) {
            assert.deepStrictEqual(verifyInputValue('12', type), { value: null, err: true, errmsg: '需要指定驗證類型' }, String(type))
        }
    })

    it('type給函數: value為其回傳值, 不判錯; 其拋錯原樣外拋', function() {
        let got = []
        let r = verifyInputValue('12', (v) => {
            got.push(v)
            return { x: v }
        })
        assert.deepStrictEqual(got, ['12'])
        assert.deepStrictEqual(r, { value: { x: '12' }, err: false, errmsg: '' })
        let e = new Error('boom')
        assert.throws(() => verifyInputValue('12', () => {
            throw e
        }), (x) => x === e)
    })

    describe(`type='custom'`, function() {

        let custom = (value, funCustom) => verifyInputValue(value, 'custom', { funCustom })

        it('以輸入值呼叫funCustom一次, 回傳其value、err、errmsg三鍵(其他鍵不帶出)', function() {
            let got = []
            let r = custom('7', (v) => {
                got.push(v)
                return { value: '7x', err: false, errmsg: '', extra: 1 }
            })
            assert.deepStrictEqual(got, ['7'])
            assert.deepStrictEqual(r, { value: '7x', err: false, errmsg: '' })
        })

        it('err為true時回傳funCustom之value與errmsg; value可為數字或字串', function() {
            assert.deepStrictEqual(custom('500', () => ({ value: 100, err: true, errmsg: '>100' })), { value: 100, err: true, errmsg: '>100' })
            assert.deepStrictEqual(custom('a', () => ({ value: '', err: true, errmsg: 'bad' })), { value: '', err: true, errmsg: 'bad' })
            assert.deepStrictEqual(custom('a', () => ({ value: Infinity, err: false })), { value: Infinity, err: false, errmsg: undefined })
        })

        it('未給funCustom或不是函數: 拋錯', function() {
            let message = `invalid opt.funCustom: must be a function when type is 'custom'`
            assert.throws(() => verifyInputValue('1', 'custom'), { message })
            assert.throws(() => verifyInputValue('1', 'custom', {}), { message })
            assert.throws(() => verifyInputValue('1', 'custom', null), { message })
            assert.throws(() => custom('1', null), { message })
            assert.throws(() => custom('1', 'isnum'), { message })
        })

        it('funCustom未回傳物件(undefined、null): 拋err型別之固定訊息, 不是讀取屬性失敗之TypeError', function() {
            let message = `invalid return.err: must be a boolean when type is 'custom'`
            assert.throws(() => custom('1', () => undefined), { name: 'Error', message })
            assert.throws(() => custom('1', () => null), { name: 'Error', message })
        })

        it('type不是custom時opt給null不影響判定', function() {
            assert.deepStrictEqual(verifyInputValue('5', 'isnum', null), verifyInputValue('5', 'isnum'))
        })

        it('回傳之err不是布林: 拋錯', function() {
            let message = `invalid return.err: must be a boolean when type is 'custom'`
            for (let err of [undefined, 'y', 0, null]) {
                assert.throws(() => custom('1', () => ({ value: '1', err, errmsg: 'x' })), { message }, String(err))
            }
        })

        it('err為true而errmsg不是非空字串: 拋錯', function() {
            let message = `invalid return.errmsg: must be a non-empty string when return.err is true and type is 'custom'`
            for (let errmsg of [undefined, '', 1, null]) {
                assert.throws(() => custom('1', () => ({ value: '1', err: true, errmsg })), { message }, String(errmsg))
            }
        })

        it('回傳之value不是數字或字串: 拋錯', function() {
            let message = `invalid return.value: must be a number or a string when type is 'custom'`
            for (let value of [undefined, null, NaN, true, {}, []]) {
                assert.throws(() => custom('1', () => ({ value, err: false })), { message }, String(value))
            }
        })

        it('funCustom拋錯: 原錯誤物件外拋', function() {
            let e = new Error('boom')
            assert.throws(() => custom('1', () => {
                throw e
            }), (x) => x === e)
        })

        it('funCustom為async且拒絕: 拋err型別之固定訊息, 且不留未處理之拒絕', async function() {
            let got = []
            let onUnhandled = (reason) => got.push(reason)
            process.on('unhandledRejection', onUnhandled)
            try {
                assert.throws(() => custom('1', async() => {
                    throw new Error('rejected-by-test')
                }), { message: `invalid return.err: must be a boolean when type is 'custom'` })
                await new Promise((resolve) => setImmediate(resolve))
                await new Promise((resolve) => setImmediate(resolve))
            }
            finally {
                process.off('unhandledRejection', onUnhandled)
            }
            assert.deepStrictEqual(got, [])
        })

        it('回傳之物件讀取then即拋錯: 不影響結果, 不外拋', async function() {
            let got = []
            let onUnhandled = (reason) => got.push(reason)
            process.on('unhandledRejection', onUnhandled)
            try {
                let o = { value: '1', err: false, errmsg: '' }
                Object.defineProperty(o, 'then', {
                    get: () => {
                        throw new Error('then-getter')
                    },
                })
                assert.deepStrictEqual(custom('1', () => o), { value: '1', err: false, errmsg: '' })
                await new Promise((resolve) => setImmediate(resolve))
                await new Promise((resolve) => setImmediate(resolve))
            }
            finally {
                process.off('unhandledRejection', onUnhandled)
            }
            assert.deepStrictEqual(got, [])
        })

        it('回傳之物件另有then屬性(非原生Promise): 不呼叫then', function() {
            let called = 0
            let r = custom('1', () => ({
                value: '1',
                err: false,
                errmsg: '',
                then: () => {
                    called++
                },
            }))
            assert.deepStrictEqual(r, { value: '1', err: false, errmsg: '' })
            assert.strictEqual(called, 0)
        })

    })

})
