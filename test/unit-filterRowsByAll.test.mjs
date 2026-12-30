import assert from 'assert'
import filterRowsByAll from '../src/js/filterRowsByAll.mjs'


//filterRowsByAll(rows, filterall, opt)之契約測試: 表格全表過濾, 逐欄判斷是否含有關鍵字
//
//行為表(判定依序):
//  F1 rows不是陣列                   -> [](先於F2判定, 與filterall無關)
//  F2 filterall為''或其他無效值       -> 視同未給, 回傳輸入之同一陣列(同一參照, 不過濾)
//  F3 其餘: 各列逐欄比對, 任一欄之文字含有關鍵字(區分大小寫、字面比對, null與undefined為空)即保留, 不跨欄
//     -> 回傳保留之列所組成之新陣列(順序同輸入、列為同一參照)
//  F4 不改動輸入之rows與各列
//  F5 filterall為陣列                -> 多個關鍵字, 任一關鍵字於任一欄命中即保留; 無效之元素略去, 全部無效視同未給
//  F6 opt.keys                       -> 只比對指定之欄位, 取值規則同pickRowsByKeys; 空陣列為無欄位參與
//  F7 opt.getText(value, key, row)   -> 以其回傳之文字比對
//  F8 讀取欄位值或opt.getText拋錯    -> 該欄視為空文字, 其餘欄與其他列照常比對; opt.onError(err, { key, row })每次過濾至多1次
//下列各案以註解「格:」標明所對應之格


//clone, 以JSON深拷貝(僅用於可JSON化之夾具)
let clone = (v) => JSON.parse(JSON.stringify(v))

//mkRows, 造出各列, 以i區分每一筆(值逐筆相異)
let mkRows = () => [
    { id: 1, name: 'Alice', city: 'Taipei' },
    { id: 2, name: 'Bob', city: 'Tainan' },
    { id: 3, name: 'Carol', city: 'Taichung' },
    { id: 4, name: 'Dave', city: 'Hsinchu' },
    { id: 5, name: 'Erin', city: 'Taipei' },
]


describe(`filterRowsByAll`, function() {

    describe(`F1 rows不是陣列回傳空陣列`, function() {

        it(`null、undefined、物件、字串、數字、布林、函數、Set、類陣列物件回傳[](filterall為''或非空皆然)`, function() { //格:F1
            let cases = [null, undefined, {}, { a: 1 }, 'abc', '', 5, 0, true, false, () => [], new Set([{ a: 1 }]), { length: 1, 0: { a: 1 } }]
            for (let v of cases) {
                for (let f of ['', 'a']) {
                    let r = filterRowsByAll(v, f)
                    assert.ok(Array.isArray(r), `rows為${typeof v}, 須回傳陣列`)
                    assert.deepStrictEqual(r, [], `rows為${typeof v}, filterall為${JSON.stringify(f)}`)
                }
            }
        })

        it(`不給引數回傳[]`, function() { //格:F1
            assert.deepStrictEqual(filterRowsByAll(), [])
        })

    })

    describe(`F2 filterall為空字串回傳輸入之同一陣列`, function() {

        it(`回傳同一參照(不複製), 列與列序不變`, function() { //格:F2
            let rows = mkRows()
            let r = filterRowsByAll(rows, '')
            assert.strictEqual(r, rows)
            assert.strictEqual(r.length, 5)
        })

        it(`空陣列亦回傳同一參照`, function() { //格:F2
            let rows = []
            assert.strictEqual(filterRowsByAll(rows, ''), rows)
        })

        it(`含null列、空物件列、原始值列之陣列亦原樣回傳同一參照(不逐列判斷)`, function() { //格:F2
            let rows = [null, undefined, {}, 5, 'x', { a: null }]
            let r = filterRowsByAll(rows, '')
            assert.strictEqual(r, rows)
            assert.strictEqual(r.length, 6)
        })

    })

    describe(`F2 filterall為其他無效值視同未給`, function() {

        it(`null、undefined、NaN、布林、物件、函數、Symbol皆不過濾, 回傳同一參照`, function() { //格:F2
            let rows = mkRows()
            rows.push({ id: 6, name: 'null', city: 'true' })
            for (let v of [null, undefined, NaN, true, false, {}, { a: 1 }, () => 'Tai', Symbol('Tai')]) {
                assert.ok(filterRowsByAll(rows, v) === rows, String(v))
            }
            assert.ok(filterRowsByAll(rows) === rows, '不給')
        })

        it(`數字為有效關鍵字, 以其文字比對(0亦同)`, function() { //格:F3(與F2之界線)
            let rows = [{ a: 10 }, { a: 'x3' }, { a: 25 }]
            assert.deepStrictEqual(filterRowsByAll(rows, 0), [{ a: 10 }])
            assert.deepStrictEqual(filterRowsByAll(rows, 3), [{ a: 'x3' }])
        })

    })

    describe(`F3 逐欄比對過濾`, function() {

        it(`保留任一欄含有filterall之列, 列序同輸入、列為同一參照`, function() { //格:F3
            let rows = mkRows()
            let r = filterRowsByAll(rows, 'Tai')
            assert.strictEqual(r.length, 4)
            assert.deepStrictEqual(r.map((x) => x.id), [1, 2, 3, 5])
            assert.strictEqual(r[0], rows[0])
            assert.strictEqual(r[1], rows[1])
            assert.strictEqual(r[2], rows[2])
            assert.strictEqual(r[3], rows[4])
        })

        it(`比對範圍含全部欄位(數字欄位亦參與, 以其字串形式)`, function() { //格:F3
            let rows = mkRows()
            assert.deepStrictEqual(filterRowsByAll(rows, 'Hsin').map((x) => x.id), [4])
            assert.deepStrictEqual(filterRowsByAll(rows, 'Bob').map((x) => x.id), [2])
            assert.deepStrictEqual(filterRowsByAll(rows, '3').map((x) => x.id), [3])
            assert.deepStrictEqual(filterRowsByAll([{ a: 12 }, { a: 21 }, { a: 3 }], '12').map((x) => x.a), [12])
        })

        it(`無任何列符合回傳[](新陣列)`, function() { //格:F3
            let rows = mkRows()
            let r = filterRowsByAll(rows, 'zzz')
            assert.deepStrictEqual(r, [])
            assert.notStrictEqual(r, rows)
        })

        it(`全部列皆符合時回傳新陣列(非輸入之同一參照), 內容同輸入`, function() { //格:F3
            let rows = [{ a: 'xa' }, { a: 'xb' }, { a: 'xc' }]
            let r = filterRowsByAll(rows, 'x')
            assert.notStrictEqual(r, rows)
            assert.deepStrictEqual(r, rows)
            assert.strictEqual(r[0], rows[0])
            assert.strictEqual(r[2], rows[2])
        })

        it(`區分大小寫`, function() { //格:F3
            let rows = [{ a: 'Rain' }, { a: 'rain' }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'R'), [{ a: 'Rain' }])
            assert.deepStrictEqual(filterRowsByAll(rows, 'r'), [{ a: 'rain' }])
            assert.deepStrictEqual(filterRowsByAll(rows, 'rain'), [{ a: 'rain' }])
        })

        it(`各欄分開比對: 關鍵字跨相鄰兩欄之文字者不符, 與鍵之順序無關`, function() { //格:F3
            let rows = [{ a: 'abc', b: 1 }, { b: 1, a: 'abc' }, { a: 'xc1', b: 2 }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'c1'), [{ a: 'xc1', b: 2 }])
            assert.deepStrictEqual(filterRowsByAll(rows, '1a'), [])
            assert.deepStrictEqual(filterRowsByAll(rows, 'c,1'), [])
            assert.strictEqual(filterRowsByAll([{ a: 'a', b: 'b' }], 'ab').length, 0)
            assert.strictEqual(filterRowsByAll([{ b: 'b', a: 'a' }], 'ba').length, 0)
        })

        it(`命中之欄位於首欄、中間欄、末欄皆保留`, function() { //格:F3
            let rows = [{ a: 'k', b: 'x', c: 'y' }, { a: 'x', b: 'k', c: 'y' }, { a: 'x', b: 'y', c: 'k' }, { a: 'x', b: 'y', c: 'z' }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'k'), rows.slice(0, 3))
        })

        it(`null與undefined視為空(不產生'null'、'undefined'字樣), 布林以其字串形式參與`, function() { //格:F3
            let rows = [{ a: 'x', b: null, c: undefined, d: 'y' }, { a: true, b: false }]
            assert.strictEqual(filterRowsByAll(rows, 'x').length, 1)
            assert.strictEqual(filterRowsByAll(rows, 'null').length, 0)
            assert.strictEqual(filterRowsByAll(rows, 'undefined').length, 0)
            assert.strictEqual(filterRowsByAll(rows, 'true').length, 1)
            assert.strictEqual(filterRowsByAll(rows, 'false').length, 1)
        })

        it(`filterall以字面比對: 正規式與萬用字元之特殊字元無特殊意義`, function() { //格:F3
            let rows = [{ a: 'a.b' }, { a: 'axb' }, { a: 'a*b' }, { a: '(x)' }, { a: '[1]' }]
            assert.deepStrictEqual(filterRowsByAll(rows, '.'), [{ a: 'a.b' }])
            assert.deepStrictEqual(filterRowsByAll(rows, 'a.b'), [{ a: 'a.b' }]) //若為正規式會連'axb'一併符合
            assert.deepStrictEqual(filterRowsByAll(rows, '*'), [{ a: 'a*b' }])
            assert.deepStrictEqual(filterRowsByAll(rows, '(x)'), [{ a: '(x)' }])
            assert.deepStrictEqual(filterRowsByAll(rows, '[1]'), [{ a: '[1]' }])
        })

        it(`filterall為空白字串時仍過濾(只有''不過濾): 保留含空白之列`, function() { //格:F3(與F2之界線)
            let rows = [{ a: 'a b' }, { a: 'ab' }, { a: ' ' }]
            assert.deepStrictEqual(filterRowsByAll(rows, ' '), [{ a: 'a b' }, { a: ' ' }])
        })

        it(`中文與多位元組字元`, function() { //格:F3
            let rows = [{ n: '台北市' }, { n: '台南市' }, { n: '新竹縣' }]
            assert.deepStrictEqual(filterRowsByAll(rows, '台'), [{ n: '台北市' }, { n: '台南市' }])
            assert.deepStrictEqual(filterRowsByAll(rows, '北市'), [{ n: '台北市' }])
        })

        it(`欄位值不可轉文字(無原型之物件、Symbol)者視為空, 不拋錯, 同列之其他欄照常比對`, function() { //格:F3
            let rows = [{ a: Object.create(null), b: 'x1' }, { a: Symbol('x'), b: 'y' }]
            let r = filterRowsByAll(rows, 'x')
            assert.strictEqual(r.length, 1)
            assert.ok(r[0] === rows[0])
        })

        it(`無任何文字之列(null列、undefined列、空物件、值皆為空)不被保留, 且不拋錯`, function() { //格:F3
            let rows = [null, undefined, {}, { a: null }, { a: '', b: undefined }, { a: 'x' }]
            let r = filterRowsByAll(rows, 'x')
            assert.deepStrictEqual(r, [{ a: 'x' }])
        })

        it(`稀疏陣列之空洞視為無值: 不被保留、不拋錯, 其餘列照常保留`, function() { //格:F3
            let rows = []
            rows[0] = { a: 'x1' }
            rows[2] = { a: 'x2' }
            rows.length = 4
            assert.strictEqual(1 in rows, false, '前提: 索引1為空洞')
            assert.strictEqual(3 in rows, false, '前提: 索引3為空洞')
            let r = filterRowsByAll(rows, 'x')
            assert.deepStrictEqual(r, [{ a: 'x1' }, { a: 'x2' }])
            assert.strictEqual(r.length, 2)
        })

        it(`巢狀之陣列值與物件值以其字串形式參與(陣列為逗號串接)`, function() { //格:F3
            let rows = [{ a: [1, 2] }, { a: [3] }]
            assert.deepStrictEqual(filterRowsByAll(rows, '1,2'), [{ a: [1, 2] }])
            assert.deepStrictEqual(filterRowsByAll(rows, '3'), [{ a: [3] }])
        })

        it(`重複呼叫結果一致(無殘留狀態)`, function() { //格:F3
            let rows = mkRows()
            let r1 = filterRowsByAll(rows, 'Tai')
            let r2 = filterRowsByAll(rows, 'Tai')
            assert.deepStrictEqual(r1, r2)
            assert.notStrictEqual(r1, r2)
        })

    })

    describe(`F4 不改動輸入`, function() {

        it(`過濾後輸入之rows與各列不變`, function() { //格:F4
            let rows = mkRows()
            rows.push(null)
            let before = clone(rows)
            let ref = rows.slice()
            filterRowsByAll(rows, 'Tai')
            filterRowsByAll(rows, '')
            assert.deepStrictEqual(rows, before)
            for (let i = 0; i < rows.length; i++) {
                assert.strictEqual(rows[i], ref[i], `第${i}列之參照不變`)
            }
        })

    })

    describe(`F5 filterall為陣列`, function() {

        it(`任一關鍵字於任一欄命中即保留, 不同關鍵字可命中不同欄與不同列`, function() { //格:F5
            let rows = mkRows()
            assert.deepStrictEqual(filterRowsByAll(rows, ['Bob', 'Hsin']).map((x) => x.id), [2, 4])
            assert.deepStrictEqual(filterRowsByAll(rows, ['Alice', 'zzz']).map((x) => x.id), [1])
            assert.deepStrictEqual(filterRowsByAll(rows, [3, 'Erin']).map((x) => x.id), [3, 5])
            assert.deepStrictEqual(filterRowsByAll(rows, ['zzz']), [])
        })

        it(`無效之元素略去; 全部無效或空陣列視同未給, 回傳同一參照`, function() { //格:F5
            let rows = mkRows()
            assert.deepStrictEqual(filterRowsByAll(rows, ['', null, 'Bob']).map((x) => x.id), [2])
            for (let v of [[], [''], [null, undefined, NaN, {}]]) {
                assert.ok(filterRowsByAll(rows, v) === rows)
            }
        })

    })

    describe(`F6 opt.keys指定參與比對之欄位`, function() {

        it(`只比對指定之欄位, 其餘欄位含關鍵字者不保留`, function() { //格:F6
            let rows = [{ id: 'k1', name: 'a' }, { id: 'x2', name: 'k' }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'k', { keys: ['name'] }), [{ id: 'x2', name: 'k' }])
            assert.deepStrictEqual(filterRowsByAll(rows, 'k', { keys: ['name', 'id'] }), rows)
        })

        it(`含點之鍵為一個鍵名, 不比對巢狀值; 列無此欄位者視為空; 內建成員名只認自有欄位`, function() { //格:F6
            let rows = [{ a: { b: 'k' } }, { a: 'k' }, null, { 'a.b': 'k' }, JSON.parse('{"constructor": "Object"}')]
            assert.deepStrictEqual(filterRowsByAll(rows, 'k', { keys: ['a.b'] }), [{ 'a.b': 'k' }])
            let r = filterRowsByAll(rows, 'Object', { keys: ['constructor'] })
            assert.strictEqual(r.length, 1)
            assert.ok(r[0] === rows[4])
        })

        it(`空陣列為無欄位參與: 有關鍵字時回傳[], 無關鍵字時仍回傳同一參照`, function() { //格:F6
            let rows = mkRows()
            assert.deepStrictEqual(filterRowsByAll(rows, 'Tai', { keys: [] }), [])
            assert.ok(filterRowsByAll(rows, '', { keys: [] }) === rows)
        })

        it(`keys或opt不是有效值者, 比對全部欄位`, function() { //格:F6
            let rows = mkRows()
            for (let opt of [undefined, null, {}, 5, { keys: null }, { keys: 'name' }, { getText: 'x' }]) {
                assert.deepStrictEqual(filterRowsByAll(rows, 'Tai', opt).map((x) => x.id), [1, 2, 3, 5])
            }
        })

    })

    describe(`F7 opt.getText取欄位文字`, function() {

        it(`以其回傳之文字比對, 傳入欄位值、鍵與該列; 可與keys並用`, function() { //格:F7
            let rows = [{ s: 0, t: 'p' }, { s: 1, t: 'q' }]
            let calls = []
            let getText = (value, key, row) => {
                calls.push([value, key, rows.indexOf(row)])
                return key === 's' ? ['停用', '啟用'][value] : value
            }
            assert.deepStrictEqual(filterRowsByAll(rows, '啟用', { getText }), [{ s: 1, t: 'q' }])
            assert.deepStrictEqual(calls, [[0, 's', 0], ['p', 't', 0], [1, 's', 1]], '命中後不再取同列之其餘欄')
            assert.deepStrictEqual(filterRowsByAll(rows, '0', { getText }), [], '不再以原值比對')
            assert.deepStrictEqual(filterRowsByAll(rows, 'q', { getText, keys: ['s'] }), [])
            calls = []
            assert.deepStrictEqual(filterRowsByAll(rows, '啟用', { getText, keys: ['s'] }), [{ s: 1, t: 'q' }])
            assert.deepStrictEqual(calls, [[0, 's', 0], [1, 's', 1]], '給予keys者亦傳入鍵與該列')
        })

        it(`回傳null、undefined者視為空, 回傳數字者以其文字比對`, function() { //格:F7
            let rows = [{ a: 'x' }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'null', { getText: () => null }), [])
            assert.deepStrictEqual(filterRowsByAll(rows, 'undefined', { getText: () => undefined }), [])
            assert.deepStrictEqual(filterRowsByAll(rows, '2', { getText: () => 123 }), rows)
        })

    })

    describe(`F8 讀取或取文字時拋錯`, function() {

        //bad, 讀取key即拋錯之列
        let bad = (o, key, msg) => Object.defineProperty(o, key, {
            enumerable: true,
            get: () => {
                throw new Error(msg)
            },
        })
        let mk = () => [{ id: 1, a: 'x', z: 'k' }, bad({ id: 2, z: 'k' }, 'a', 'e2'), bad({ id: 3, z: 'q' }, 'a', 'e3'), { id: 4, a: 'k', z: '' }]
        let ids = (rows) => rows.map((v) => Object.getOwnPropertyDescriptor(v, 'id').value)

        for (let [name, opt] of [['比對全部欄位', {}], ['給keys', { keys: ['a', 'z'] }]]) {

            it(`${name}: 存取器拋錯之欄視為空文字, 該列其餘欄與其他列照常比對`, function() { //格:F8
                assert.deepStrictEqual(ids(filterRowsByAll(mk(), 'k', opt)), [1, 2, 4])
                assert.deepStrictEqual(ids(filterRowsByAll(mk(), 'none', opt)), [])
            })

            it(`${name}: onError只收到第一個拋錯之欄, 帶出原錯誤、鍵與該列`, function() { //格:F8
                let calls = []
                let rows = mk()
                let r = filterRowsByAll(rows, 'q', { ...opt, onError: (...args) => calls.push(args) })
                assert.deepStrictEqual(ids(r), [3])
                assert.strictEqual(calls.length, 1)
                assert.strictEqual(calls[0].length, 2)
                assert.strictEqual(calls[0][0].message, 'e2')
                assert.deepStrictEqual(Object.keys(calls[0][1]), ['key', 'row'])
                assert.strictEqual(calls[0][1].key, 'a')
                assert.ok(calls[0][1].row === rows[1])
                filterRowsByAll(rows, 'q', { ...opt, onError: (...args) => calls.push(args) })
                assert.strictEqual(calls.length, 2, '每次過濾各自計')
            })

        }

        it(`getText拋錯之欄視為空文字; 讀取拋錯之欄不呼叫getText`, function() { //格:F8
            let calls = []
            let errs = []
            let getText = (value, key, row) => {
                calls.push([row === rows[1], key])
                if (value === 'x') {
                    throw new Error('ex')
                }
                return value
            }
            let rows = mk()
            assert.deepStrictEqual(ids(filterRowsByAll(rows, 'k', { getText, keys: ['a', 'z'], onError: (err, msg) => errs.push([err.message, msg.key]) })), [1, 2, 4])
            assert.deepStrictEqual(calls.filter((v) => v[0]), [[true, 'z']])
            assert.deepStrictEqual(errs, [['ex', 'a']])
        })

        it(`onError自身拋錯或回傳失敗之Promise者, 不影響結果, 亦不再呼叫`, async function() { //格:F8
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
                    assert.deepStrictEqual(ids(filterRowsByAll(mk(), 'k', { onError })), [1, 2, 4])
                    assert.strictEqual(n, 1)
                }
                await new Promise((resolve) => setImmediate(resolve))
            }
            finally {
                process.off('unhandledRejection', onRej)
            }
            assert.strictEqual(rejs.length, 0)
        })

        it(`沒有拋錯者不呼叫onError; onError不是函數者視同未給`, function() { //格:F8
            let n = 0
            assert.strictEqual(filterRowsByAll(mkRows(), 'Tai', { onError: () => n++ }).length, 4)
            assert.strictEqual(n, 0)
            for (let onError of [null, 'x', {}, 5]) {
                assert.deepStrictEqual(ids(filterRowsByAll(mk(), 'k', { onError })), [1, 2, 4])
            }
        })

        it(`給keys而列為字串者沒有欄位, 不以其字元比對`, function() { //格:F6
            assert.deepStrictEqual(filterRowsByAll(['kab', { 0: 'k' }], 'k', { keys: ['0', 'length'] }), [{ 0: 'k' }])
        })

    })

    describe(`端到端: 以過濾結果驅動表格顯示之不變式`, function() {

        it(`各filterall之結果列 = 逐列逐欄以indexOf獨立算出之列(10列 x 多個filterall)`, function() { //格:F3
            let rows = []
            for (let i = 0; i < 10; i++) {
                rows.push({ id: i, name: `user${i}`, tag: i % 2 === 0 ? 'even' : 'odd', note: i % 3 === 0 ? null : `n${i * 7}` })
            }
            //以字面寫出之各列各欄文字(欄序id、name、tag、note), 期望以indexOf獨立算出, 不呼叫被測函數
            let texts = [
                ['0', 'user0', 'even', ''],
                ['1', 'user1', 'odd', 'n7'],
                ['2', 'user2', 'even', 'n14'],
                ['3', 'user3', 'odd', ''],
                ['4', 'user4', 'even', 'n28'],
                ['5', 'user5', 'odd', 'n35'],
                ['6', 'user6', 'even', ''],
                ['7', 'user7', 'odd', 'n49'],
                ['8', 'user8', 'even', 'n56'],
                ['9', 'user9', 'odd', ''],
            ]
            let expectedIds = (f) => texts.map((ts, i) => (ts.some((t) => t.indexOf(f) !== -1) ? i : -1)).filter((i) => i >= 0)
            for (let f of ['user', 'even', 'odd', 'n7', 'n14', 'user1', '0user0', 'even1', 'zzz', 'dd', 'ven', '5', 'n']) {
                let r = filterRowsByAll(rows, f)
                assert.deepStrictEqual(r.map((x) => x.id), expectedIds(f), `filterall=${f}`)
            }
        })

    })

})
