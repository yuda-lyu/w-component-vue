import assert from 'assert'
import pickRowsByKeys from '../src/js/pickRowsByKeys.mjs'
import getRowValue from '../src/js/getRowValue.mjs'


//pickRowsByKeys(rows, keys, opt)之契約測試: 依keys由各列取出欄位, 回傳新列物件陣列
//
//行為表(判定依序):
//  P1 rows不是陣列                       -> []
//  P2 keys不是陣列, 或keys為空陣列         -> []
//  P3 各列以字面鍵名取值                 -> 含'.'者('a.b')亦為一個鍵名, 不取巢狀值; 取不到(undefined)為'', null維持null, 0、false、''保留
//  P4 取得之值以自有鍵寫入新列物件         -> 含鍵名'__proto__'(以JSON.parse造出之自有鍵), 結果物件之原型為Object.prototype
//  P5 結果之各列為新物件                   -> 只含keys之鍵、鍵序同keys、重複key只留一個、不改動輸入之rows與其各列
//  P6 key為物件之內建成員名             -> 只認列之自有欄位, 無此欄位為''
//  P7 讀取欄位值拋錯                     -> 該欄為'', 其餘欄與其他列照常; opt.onError(err, { key, row })每次呼叫至多1次
//下列各案以註解「格:」標明所對應之格


//mkRows, 造出各列, 以i區分每一筆(值逐筆相異)
let mkRows = (n) => {
    let rs = []
    for (let i = 0; i < n; i++) {
        rs.push({ id: i, name: `n${i}`, extra: i * 10, deep: { v: i } })
    }
    return rs
}

//clone, 以JSON深拷貝(僅用於可JSON化之夾具)
let clone = (v) => JSON.parse(JSON.stringify(v))

//hasOwn
let hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k)


describe(`pickRowsByKeys`, function() {

    describe(`P1 rows不是陣列回傳空陣列`, function() {

        it(`null、undefined、物件、字串、數字、布林、函數、Set、類陣列物件回傳[]`, function() { //格:P1
            let cases = [null, undefined, {}, { a: 1 }, 'abc', '', 5, 0, true, false, () => [], new Set([{ a: 1 }]), { length: 1, 0: { a: 1 } }]
            for (let v of cases) {
                let r = pickRowsByKeys(v, ['a'])
                assert.ok(Array.isArray(r), `rows為${typeof v}, 須回傳陣列`)
                assert.deepStrictEqual(r, [], `rows為${typeof v}`)
            }
        })

        it(`不給引數回傳[]`, function() { //格:P1與P2
            assert.deepStrictEqual(pickRowsByKeys(), [])
        })

    })

    describe(`P2 keys不是陣列或為空陣列回傳空陣列`, function() {

        it(`keys為空陣列回傳[](rows有多列亦然)`, function() { //格:P2
            assert.deepStrictEqual(pickRowsByKeys(mkRows(3), []), [])
            assert.deepStrictEqual(pickRowsByKeys([{}], []), [])
            assert.deepStrictEqual(pickRowsByKeys([{ a: 1 }, { a: 2 }], []), [])
        })

        it(`keys為null、undefined、字串、數字、物件、Set、類陣列物件回傳[]`, function() { //格:P2
            let cases = [null, undefined, 'a', 'abc', '', 5, 0, true, { a: 1 }, { length: 1, 0: 'a' }, new Set(['a']), () => ['a']]
            for (let v of cases) {
                let r = pickRowsByKeys(mkRows(2), v)
                assert.ok(Array.isArray(r), `keys為${typeof v}, 須回傳陣列`)
                assert.deepStrictEqual(r, [], `keys為${typeof v}`)
            }
        })

        it(`rows與keys皆無效回傳[]`, function() { //格:P1與P2
            assert.deepStrictEqual(pickRowsByKeys(null, null), [])
            assert.deepStrictEqual(pickRowsByKeys({}, []), [])
        })

        it(`rows為空陣列、keys有效時回傳[](每次為新陣列)`, function() { //格:P5(無列可取)
            let rows = []
            let r = pickRowsByKeys(rows, ['a'])
            assert.deepStrictEqual(r, [])
            assert.notStrictEqual(r, rows)
        })

    })

    describe(`P3 以字面鍵名取值`, function() {

        it(`一般鍵取各列之值, 列數與列序同輸入`, function() { //格:P3
            let rows = mkRows(5)
            let r = pickRowsByKeys(rows, ['id', 'name'])
            assert.strictEqual(r.length, 5)
            for (let i = 0; i < 5; i++) {
                assert.deepStrictEqual(r[i], { id: i, name: `n${i}` }, `第${i}列`)
            }
        })

        it(`取不到之鍵(列缺鍵、值為undefined)為空字串`, function() { //格:P3
            let r = pickRowsByKeys([{ a: 1 }, { b: 2 }, { a: undefined, b: 3 }], ['a', 'b', 'zz'])
            assert.deepStrictEqual(r, [
                { a: 1, b: '', zz: '' },
                { a: '', b: 2, zz: '' },
                { a: '', b: 3, zz: '' },
            ])
        })

        it(`null、0、false、空字串、NaN維持原值, 不被換成空字串(空字串只代undefined)`, function() { //格:P3
            let r = pickRowsByKeys([{ a: null, b: 0, c: false, d: '', e: NaN }], ['a', 'b', 'c', 'd', 'e'])
            assert.strictEqual(r.length, 1)
            assert.strictEqual(r[0].a, null)
            assert.strictEqual(r[0].b, 0)
            assert.strictEqual(r[0].c, false)
            assert.strictEqual(r[0].d, '')
            assert.ok(Number.isNaN(r[0].e))
        })

        it(`含點或中括號之key為一個鍵名: 不取巢狀值, 列自有該鍵者取其值`, function() { //格:P3
            let rows = [
                { a: { b: { c: 'x' } }, arr: [10, 20] },
                { 'a.b': 'own', 'arr[1]': 7, 'a': { b: { c: 'x' } }, 'arr': [30, 40] },
                { a: null },
                {},
            ]
            let r = pickRowsByKeys(rows, ['a.b', 'a.b.c', 'arr.1', 'arr[1]'])
            assert.deepStrictEqual(r, [
                { 'a.b': '', 'a.b.c': '', 'arr.1': '', 'arr[1]': '' },
                { 'a.b': 'own', 'a.b.c': '', 'arr.1': '', 'arr[1]': 7 },
                { 'a.b': '', 'a.b.c': '', 'arr.1': '', 'arr[1]': '' },
                { 'a.b': '', 'a.b.c': '', 'arr.1': '', 'arr[1]': '' },
            ])
        })

        it(`key為物件之內建成員名而列無此欄位者為空字串, 不取到繼承而來之函數`, function() { //格:P6
            let names = Object.getOwnPropertyNames(Object.prototype)
            assert.ok(names.includes('constructor') && names.includes('__proto__') && names.includes('toString'), '前提: 內建成員名')
            let r = pickRowsByKeys([{ a: 1 }, null, Object.create(null)], [...names, 'constructor.name', 'a'])
            for (let i = 0; i < 3; i++) {
                for (let k of [...names, 'constructor.name']) {
                    assert.strictEqual(Object.getOwnPropertyDescriptor(r[i], k).value, '', `第${i}列 ${k}`)
                }
            }
            assert.strictEqual(r[0].a, 1)
        })

        it(`列為無原型之物件者照常取值, 自有之內建成員名欄位亦同`, function() { //格:P3與P6
            let row = Object.assign(Object.create(null), { a: 1, constructor: 'c' })
            let o = pickRowsByKeys([row], ['a', 'constructor', 'x'])[0]
            assert.strictEqual(o.a, 1)
            assert.strictEqual(Object.getOwnPropertyDescriptor(o, 'constructor').value, 'c')
            assert.strictEqual(o.x, '')
        })

        it(`列為類別實例時, 類別所定義之getter照常取值`, function() { //格:P3
            class Item {
                constructor(n) {
                    this.n = n
                }

                get label() {
                    return `No.${this.n}`
                }
            }
            assert.deepStrictEqual(pickRowsByKeys([new Item(3), { n: 4 }], ['n', 'label']), [
                { n: 3, label: 'No.3' },
                { n: 4, label: '' },
            ])
        })

        it(`key為數字者, 結果鍵名為其文字`, function() { //格:P3
            assert.deepStrictEqual(pickRowsByKeys([{ 1: 'x' }, ['p', 'q']], [1]), [{ 1: 'x' }, { 1: 'q' }])
        })

        it(`值為物件、陣列者以同一參照傳出(只取值, 不複製)`, function() { //格:P3
            let rows = [{ o: { x: 1 }, a: [1, 2] }]
            let r = pickRowsByKeys(rows, ['o', 'a'])
            assert.strictEqual(r[0].o, rows[0].o)
            assert.strictEqual(r[0].a, rows[0].a)
        })

        it(`列為null、undefined、原始值時, 各鍵為空字串(不拋錯)`, function() { //格:P3
            let r = pickRowsByKeys([null, undefined, 5, true], ['a', 'b'])
            assert.deepStrictEqual(r, [
                { a: '', b: '' },
                { a: '', b: '' },
                { a: '', b: '' },
                { a: '', b: '' },
            ])
        })

    })

    describe(`列為原始值者沒有欄位`, function() {

        it(`字串列不取到字元與長度, 其他原始值不取到其類別之成員: 各鍵皆為空字串`, function() { //格:P3
            let rows = ['abc', '', 5, true, Symbol('s'), 1n, null, undefined]
            let keys = ['0', 0, 'length', 'description', 'toFixed', '0.length']
            let r = pickRowsByKeys(rows, keys)
            assert.strictEqual(r.length, rows.length)
            for (let i = 0; i < rows.length; i++) {
                assert.deepStrictEqual(r[i], { '0': '', 'length': '', 'description': '', 'toFixed': '', '0.length': '' }, `第${i}列`)
                for (let key of keys) {
                    assert.strictEqual(getRowValue(rows[i], key), undefined, `第${i}列 ${key}`)
                }
            }
        })

        it(`列為陣列、函數、字串物件者照常取值`, function() { //格:P3
            let f = () => {}
            f.a = 7
            assert.strictEqual(getRowValue(['x', 'y'], 1), 'y')
            assert.strictEqual(getRowValue(['x', 'y'], 'length'), 2)
            assert.strictEqual(getRowValue(f, 'a'), 7)
            assert.strictEqual(getRowValue(new String('abc'), '1'), 'b') // eslint-disable-line no-new-wrappers
        })

    })

    describe(`P4 以自有鍵寫入, 含鍵名'__proto__'`, function() {

        it(`列有自有'__proto__'鍵(值為物件): 結果亦為自有鍵、值相同, 原型仍為Object.prototype、不被改設`, function() { //格:P4
            let row = JSON.parse('{"__proto__": {"polluted": 1}, "a": 2}')
            assert.ok(hasOwn(row, '__proto__'), '前提: 列以JSON.parse造出自有__proto__鍵')
            assert.strictEqual(Object.getPrototypeOf(row), Object.prototype, '前提: 列之原型為Object.prototype')
            let r = pickRowsByKeys([row], ['__proto__', 'a'])
            assert.strictEqual(r.length, 1)
            let o = r[0]
            assert.ok(hasOwn(o, '__proto__'), '須為自有鍵')
            assert.deepStrictEqual(Object.getOwnPropertyDescriptor(o, '__proto__').value, { polluted: 1 })
            assert.strictEqual(Object.getPrototypeOf(o), Object.prototype)
            assert.strictEqual(o.polluted, undefined, '值之成員不得透過原型鏈被讀到')
            assert.strictEqual(o.a, 2)
            assert.deepStrictEqual(Object.keys(o), ['__proto__', 'a'])
        })

        it(`列有自有'__proto__'鍵(值為原始值): 結果保留該值(以賦值寫入會被靜默忽略而遺失)`, function() { //格:P4
            let row = JSON.parse('{"__proto__": "s", "a": 2}')
            let o = pickRowsByKeys([row], ['a', '__proto__'])[0]
            assert.ok(hasOwn(o, '__proto__'), '須為自有鍵')
            assert.strictEqual(Object.getOwnPropertyDescriptor(o, '__proto__').value, 's')
            assert.strictEqual(Object.getPrototypeOf(o), Object.prototype)
            assert.deepStrictEqual(Object.keys(o), ['a', '__proto__'])
        })

        it(`'__proto__'位於keys中間或末尾, 其前後之鍵皆不受影響, 各列皆保留`, function() { //格:P4
            let rows = [
                JSON.parse('{"x": 1, "__proto__": {"k": "r0"}, "y": 2}'),
                JSON.parse('{"x": 3, "__proto__": {"k": "r1"}, "y": 4}'),
            ]
            let r = pickRowsByKeys(rows, ['x', '__proto__', 'y'])
            assert.strictEqual(r.length, 2)
            for (let i = 0; i < 2; i++) {
                assert.deepStrictEqual(Object.keys(r[i]), ['x', '__proto__', 'y'], `第${i}列鍵序`)
                assert.deepStrictEqual(Object.getOwnPropertyDescriptor(r[i], '__proto__').value, { k: `r${i}` }, `第${i}列`)
                assert.strictEqual(r[i].x, i * 2 + 1)
                assert.strictEqual(r[i].y, i * 2 + 2)
                assert.strictEqual(Object.getPrototypeOf(r[i]), Object.prototype)
            }
        })

        it(`自有'__proto__'鍵之屬性可列舉、可寫入、可設定(同一般自有鍵)`, function() { //格:P4
            let row = JSON.parse('{"__proto__": 1}')
            let d = Object.getOwnPropertyDescriptor(pickRowsByKeys([row], ['__proto__'])[0], '__proto__')
            assert.strictEqual(d.enumerable, true)
            assert.strictEqual(d.writable, true)
            assert.strictEqual(d.configurable, true)
        })

        it(`結果可經JSON序列化保留自有'__proto__'鍵`, function() { //格:P4
            let row = JSON.parse('{"__proto__": {"k": 1}, "a": 2}')
            let r = pickRowsByKeys([row], ['__proto__', 'a'])
            assert.strictEqual(JSON.stringify(r), '[{"__proto__":{"k":1},"a":2}]')
        })

        it(`列無自有'__proto__'鍵時, 結果之原型仍為Object.prototype, 全域原型不被汙染`, function() { //格:P4
            let before = Object.getOwnPropertyNames(Object.prototype).sort()
            let r = pickRowsByKeys([{ a: 1 }, null], ['a', '__proto__'])
            for (let o of r) {
                assert.strictEqual(Object.getPrototypeOf(o), Object.prototype)
            }
            assert.strictEqual(r[0].a, 1)
            assert.strictEqual(r[1].a, '')
            assert.deepStrictEqual(Object.getOwnPropertyNames(Object.prototype).sort(), before, 'Object.prototype之成員不得增減')
            assert.strictEqual({}.polluted, undefined)
        })

        it(`其他易與原型相關之鍵名('constructor'、'toString'、'hasOwnProperty')亦為自有鍵`, function() { //格:P4
            let row = JSON.parse('{"constructor": "c", "toString": "t", "hasOwnProperty": "h"}')
            let o = pickRowsByKeys([row], ['constructor', 'toString', 'hasOwnProperty'])[0]
            assert.deepStrictEqual(Object.keys(o), ['constructor', 'toString', 'hasOwnProperty'])
            assert.strictEqual(Object.getOwnPropertyDescriptor(o, 'constructor').value, 'c')
            assert.strictEqual(Object.getOwnPropertyDescriptor(o, 'toString').value, 't')
            assert.strictEqual(Object.getOwnPropertyDescriptor(o, 'hasOwnProperty').value, 'h')
        })

    })

    describe(`P7 讀取欄位值拋錯`, function() {

        //bad, 讀取key即拋錯之列
        let bad = (o, key, msg) => Object.defineProperty(o, key, {
            enumerable: true,
            get: () => {
                throw new Error(msg)
            },
        })
        let mk = () => [{ id: 1, 7: 'x', z: 'p' }, bad({ id: 2, z: 'q' }, 7, 'e2'), bad({ id: 3, z: 'r' }, 7, 'e3'), { id: 4, 7: 'y', z: 's' }]
        let keys = ['id', 7, 'z']
        let expected = [
            { id: 1, 7: 'x', z: 'p' },
            { id: 2, 7: '', z: 'q' },
            { id: 3, 7: '', z: 'r' },
            { id: 4, 7: 'y', z: 's' },
        ]

        it(`該欄為空字串, 該列其餘欄與其他列照常取值`, function() { //格:P7
            assert.deepStrictEqual(pickRowsByKeys(mk(), keys), expected)
        })

        it(`onError只收到第一個拋錯之欄, 帶出原錯誤、所給之鍵與該列; 每次呼叫各自計`, function() { //格:P7
            let calls = []
            let rows = mk()
            let onError = (...args) => calls.push(args)
            assert.deepStrictEqual(pickRowsByKeys(rows, keys, { onError }), expected)
            assert.strictEqual(calls.length, 1)
            assert.strictEqual(calls[0].length, 2)
            assert.strictEqual(calls[0][0].message, 'e2')
            assert.deepStrictEqual(Object.keys(calls[0][1]), ['key', 'row'])
            assert.strictEqual(calls[0][1].key, 7)
            assert.ok(calls[0][1].row === rows[1])
            pickRowsByKeys(rows, keys, { onError })
            assert.strictEqual(calls.length, 2)
        })

        it(`onError自身拋錯或回傳失敗之Promise者, 不影響結果, 亦不再呼叫`, async function() { //格:P7
            let rejs = []
            let onRej = (err) => rejs.push(err)
            process.on('unhandledRejection', onRej)
            try {
                let n = 0
                let onErrors = [
                    () => {
                        n++
                        throw new Error('cb')
                    },
                    async () => {
                        n++
                        throw new Error('cb')
                    },
                ]
                for (let onError of onErrors) {
                    n = 0
                    assert.deepStrictEqual(pickRowsByKeys(mk(), keys, { onError }), expected)
                    assert.strictEqual(n, 1)
                }
                await new Promise((resolve) => setImmediate(resolve))
            }
            finally {
                process.off('unhandledRejection', onRej)
            }
            assert.strictEqual(rejs.length, 0)
        })

        it(`沒有拋錯者不呼叫onError; opt或onError不是有效值者視同未給`, function() { //格:P7
            let n = 0
            assert.deepStrictEqual(pickRowsByKeys([{ a: 1 }, null, {}], ['a', 'constructor'], { onError: () => n++ }).map((r) => r.a), [1, '', ''])
            assert.strictEqual(n, 0)
            for (let opt of [undefined, null, 5, {}, { onError: null }, { onError: 'x' }, { onError: {} }]) {
                assert.deepStrictEqual(pickRowsByKeys(mk(), keys, opt), expected)
            }
        })

    })

    describe(`P5 結果之各列為新物件`, function() {

        it(`結果與各列皆不是輸入之同一物件`, function() { //格:P5
            let rows = mkRows(3)
            let r = pickRowsByKeys(rows, ['id', 'name'])
            assert.notStrictEqual(r, rows)
            for (let i = 0; i < 3; i++) {
                assert.notStrictEqual(r[i], rows[i], `第${i}列`)
            }
        })

        it(`不改動輸入之rows與keys`, function() { //格:P5
            let rows = mkRows(4)
            rows.push(null)
            let keys = ['id', 'deep.v', 'nokey']
            let rowsBefore = clone(rows)
            let keysBefore = clone(keys)
            pickRowsByKeys(rows, keys)
            assert.deepStrictEqual(rows, rowsBefore)
            assert.deepStrictEqual(keys, keysBefore)
        })

        it(`只含keys之鍵(列內其他欄位被剔除), 鍵序同keys而非同原列`, function() { //格:P5
            let rows = [{ a: 1, b: 2, c: 3, d: 4 }]
            let r = pickRowsByKeys(rows, ['d', 'a'])
            assert.deepStrictEqual(Object.keys(r[0]), ['d', 'a'])
            assert.deepStrictEqual(r[0], { d: 4, a: 1 })
        })

        it(`重複之key只留一個鍵`, function() { //格:P5
            let r = pickRowsByKeys([{ a: 1, b: 2 }], ['a', 'b', 'a'])
            assert.deepStrictEqual(Object.keys(r[0]), ['a', 'b'])
            assert.deepStrictEqual(r[0], { a: 1, b: 2 })
        })

        it(`端到端不變式: 各列(含缺欄、null列)之鍵集皆等於keys, 值逐列對應`, function() { //格:P3與P5
            let rows = []
            for (let i = 0; i < 60; i++) {
                rows.push(i % 7 === 0 ? null : (i % 5 === 0 ? {} : { 'id': i, 'name': `n${i}`, 'deep.v': i * 3 }))
            }
            let keys = ['id', 'name', 'deep.v', 'missing']
            let r = pickRowsByKeys(rows, keys)
            assert.strictEqual(r.length, rows.length)
            for (let i = 0; i < rows.length; i++) {
                assert.deepStrictEqual(Object.keys(r[i]), keys, `第${i}列之鍵集`)
                if (i % 7 === 0 || i % 5 === 0) {
                    assert.deepStrictEqual(r[i], { 'id': '', 'name': '', 'deep.v': '', 'missing': '' }, `第${i}列(缺值)`)
                }
                else {
                    assert.deepStrictEqual(r[i], { 'id': i, 'name': `n${i}`, 'deep.v': i * 3, 'missing': '' }, `第${i}列`)
                }
            }
        })

    })

})
