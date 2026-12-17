import assert from 'assert'
import filterRowsByAll from '../src/js/filterRowsByAll.mjs'


//filterRowsByAll(rows, filterall)之契約測試: 表格全表過濾, 以各列全部欄位值串接後判斷是否含有filterall
//
//行為表(判定依序):
//  F1 rows不是陣列                   -> [](先於F2判定, 與filterall無關)
//  F2 filterall為''                  -> 回傳輸入之同一陣列(同一參照, 不過濾)
//  F3 其餘: 各列以join(values(row), '')串接全部欄位值(無分隔字元, null與undefined為空), 經wsemi binstr判斷是否含有filterall
//     (區分大小寫、字面比對、非空字串才有效), 含有者保留 -> 回傳保留之列所組成之新陣列(順序同輸入、列為同一參照)
//  F4 不改動輸入之rows與各列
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

    describe(`F3 依各列全部欄位值之串接過濾`, function() {

        it(`保留串接後含有filterall之列, 列序同輸入、列為同一參照`, function() { //格:F3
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

        it(`欄位值以空字串串接(無分隔字元): 可跨欄位比對, 含分隔字元之filterall不符`, function() { //格:F3
            let rows = [{ a: 'abc', b: 1 }, { a: 'abc', b: 2 }]
            assert.deepStrictEqual(filterRowsByAll(rows, 'c1'), [{ a: 'abc', b: 1 }]) //'abc1'含'c1'
            assert.deepStrictEqual(filterRowsByAll(rows, 'c2'), [{ a: 'abc', b: 2 }])
            assert.deepStrictEqual(filterRowsByAll(rows, 'c,1'), []) //若以逗號串接才會符合
            assert.deepStrictEqual(filterRowsByAll(rows, 'c 1'), [])
        })

        it(`串接順序依鍵序: 'ba'不符{a:'a', b:'b'}而'ab'符合`, function() { //格:F3
            let rows = [{ a: 'a', b: 'b' }]
            assert.strictEqual(filterRowsByAll(rows, 'ab').length, 1)
            assert.strictEqual(filterRowsByAll(rows, 'ba').length, 0)
        })

        it(`null與undefined視為空(不產生'null'、'undefined'字樣), 布林以其字串形式參與`, function() { //格:F3
            let rows = [{ a: 'x', b: null, c: undefined, d: 'y' }, { a: true, b: false }]
            assert.strictEqual(filterRowsByAll(rows, 'xy').length, 1) //null與undefined串成空
            assert.strictEqual(filterRowsByAll(rows, 'null').length, 0)
            assert.strictEqual(filterRowsByAll(rows, 'undefined').length, 0)
            assert.strictEqual(filterRowsByAll(rows, 'truefalse').length, 1)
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

        it(`串接後為空字串之列(null列、undefined列、空物件、值皆為空)不被保留, 且不拋錯`, function() { //格:F3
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

    describe(`端到端: 以過濾結果驅動表格顯示之不變式`, function() {

        it(`各filterall之結果列數 = 逐列以串接字串indexOf獨立算出之列數(10列 x 多個filterall)`, function() { //格:F3
            let rows = []
            for (let i = 0; i < 10; i++) {
                rows.push({ id: i, name: `user${i}`, tag: i % 2 === 0 ? 'even' : 'odd', note: i % 3 === 0 ? null : `n${i * 7}` })
            }
            //以字面寫出之各列串接字串(欄序id、name、tag、note, note為null者串為空), 期望以indexOf獨立算出, 不呼叫被測函數
            let joined = [
                '0user0even',
                '1user1oddn7',
                '2user2evenn14',
                '3user3odd',
                '4user4evenn28',
                '5user5oddn35',
                '6user6even',
                '7user7oddn49',
                '8user8evenn56',
                '9user9odd',
            ]
            let expectedIds = (f) => joined.map((s, i) => (s.indexOf(f) !== -1 ? i : -1)).filter((i) => i >= 0)
            for (let f of ['user', 'even', 'odd', 'n7', 'n14', 'user1', '0user0', 'even1', 'zzz', 'dd', 'ven', '5', 'n']) {
                let r = filterRowsByAll(rows, f)
                assert.deepStrictEqual(r.map((x) => x.id), expectedIds(f), `filterall=${f}`)
            }
        })

    })

})
