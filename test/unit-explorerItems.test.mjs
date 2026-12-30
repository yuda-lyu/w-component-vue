import assert from 'assert/strict'
import { isItemIn, deleteItems, moveItems } from '../src/js/explorerItems.mjs'


//unit-explorerItems: WExplorer依路徑刪除、移動與改名項目之計算(src/js/explorerItems.mjs)
//  規格: 被操作者為資料夾時含該資料夾本身與其下全部項目, 為檔案時只含該檔案; 名稱只是開頭相同者與同路徑而種類不同者不受影響; 其餘項目與順序原樣


let NAME = 'unit-explorerItems'


//ITEMS, 名稱以data開頭者各種關係並存, id各異供核對是哪一筆
let ITEMS = [
    { id: 1, type: 'folder', path: '/data' },
    { id: 2, type: 'file', path: '/data' },
    { id: 3, type: 'file', path: '/data/a.txt' },
    { id: 4, type: 'folder', path: '/data/data' },
    { id: 5, type: 'file', path: '/data/data/b.txt' },
    { id: 6, type: 'file', path: '/data.txt' },
    { id: 7, type: 'folder', path: '/data2' },
    { id: 8, type: 'file', path: '/data2/x' },
    { id: 9, type: 'file', path: '/other/data/y' },
    { id: 10, type: 'folder', path: '/dat' },
]
let ids = (items) => items.map((v) => v.id)
let paths = (items) => items.map((v) => `${v.id}:${v.path}`)


//refIn, 參考實作: 路徑切成各段後逐段比對, 不用字串開頭比對
let refIn = (item, path, type) => {
    let split = (s) => s.split('/').filter((v) => v !== '')
    let a = split(item.path)
    let b = split(path)
    let same = a.length >= b.length && b.every((v, i) => v === a[i])
    if (type === 'file') {
        return item.type === 'file' && same && a.length === b.length
    }
    return same && (a.length > b.length || item.type === 'folder')
}
let refMove = (item, pathOri, pathNew, type) => {
    if (!refIn(item, pathOri, type)) {
        return item.path
    }
    let split = (s) => s.split('/').filter((v) => v !== '')
    return '/' + [...split(pathNew), ...split(item.path).slice(split(pathOri).length)].join('/')
}


//rand, 固定種子之亂數
let genRand = (seed) => {
    let s = seed
    return () => {
        s = (s * 1103515245 + 12345) % 2147483648
        return s / 2147483648
    }
}


describe(NAME, function() {

    it('刪除資料夾: 剔除其本身與其下全部項目, 同路徑之檔案與名稱開頭相同者保留', function() {
        assert.deepEqual(ids(deleteItems(ITEMS, '/data')), [2, 6, 7, 8, 9, 10])
        assert.deepEqual(ids(deleteItems(ITEMS, '/data', 'folder')), [2, 6, 7, 8, 9, 10])
        assert.deepEqual(ids(deleteItems(ITEMS, '/data/data')), [1, 2, 3, 6, 7, 8, 9, 10])
        assert.deepEqual(ids(deleteItems(ITEMS, '/dat')), [1, 2, 3, 4, 5, 6, 7, 8, 9])
    })

    it('刪除檔案: 只剔除該檔案, 同路徑之資料夾與其下項目保留', function() {
        assert.deepEqual(ids(deleteItems(ITEMS, '/data', 'file')), [1, 3, 4, 5, 6, 7, 8, 9, 10])
        assert.deepEqual(ids(deleteItems(ITEMS, '/data2', 'file')), ids(ITEMS))
    })

    it('刪除: 其餘項目為原物件, 不改動輸入', function() {
        let before = JSON.stringify(ITEMS)
        let r = deleteItems(ITEMS, '/data')
        assert.ok(r[0] === ITEMS[1])
        assert.equal(JSON.stringify(ITEMS), before)
    })

    it('改名資料夾: 其本身與其下全部項目改用新路徑, 其餘原樣, 不改動輸入', function() {
        let before = JSON.stringify(ITEMS)
        assert.deepEqual(paths(moveItems(ITEMS, '/data', '/z')), [
            '1:/z', '2:/data', '3:/z/a.txt', '4:/z/data', '5:/z/data/b.txt', '6:/data.txt', '7:/data2', '8:/data2/x', '9:/other/data/y', '10:/dat',
        ])
        assert.equal(JSON.stringify(ITEMS), before)
    })

    it('移動檔案: 只改該檔案', function() {
        assert.deepEqual(paths(moveItems(ITEMS, '/data', '/z/data', 'file')).filter((v) => v.includes('/z')), ['2:/z/data'])
    })

    it('移動: 保留項目之其他欄位', function() {
        let items = [{ type: 'file', path: '/a/b', data: { size: 3 } }]
        assert.deepEqual(moveItems(items, '/a', '/c/d'), [{ type: 'file', path: '/c/d/b', data: { size: 3 } }])
    })

    it('路徑結尾之斜線不影響結果, 含被操作者、新路徑與項目', function() {
        assert.deepEqual(ids(deleteItems(ITEMS, '/data/')), [2, 6, 7, 8, 9, 10])
        assert.deepEqual(ids(deleteItems(ITEMS, '/data//')), [2, 6, 7, 8, 9, 10])
        assert.deepEqual(paths(moveItems(ITEMS, '/data/', '/z/')), paths(moveItems(ITEMS, '/data', '/z')))
        assert.deepEqual(ids(deleteItems([{ id: 1, type: 'folder', path: '/data/' }, { id: 2, type: 'folder', path: '/data2/' }], '/data')), [2])
        assert.equal(isItemIn({ type: 'file', path: '/data/' }, '/data', 'file'), true)
    })

    it('項目之路徑帶結尾斜線者, 移動與改名後之路徑結尾沒有斜線; 不屬於被操作者之項目原樣', function() {
        let items = [
            { id: 1, type: 'folder', path: '/x/' },
            { id: 2, type: 'folder', path: '/x/b//' },
            { id: 3, type: 'file', path: '/x/c.txt' },
            { id: 4, type: 'folder', path: '/y/' },
        ]
        assert.deepEqual(paths(moveItems(items, '/x', '/z')), ['1:/z', '2:/z/b', '3:/z/c.txt', '4:/y/'])
        assert.deepEqual(paths(moveItems(items, '/x/', '/z/w/')), ['1:/z/w', '2:/z/w/b', '3:/z/w/c.txt', '4:/y/'])
        assert.deepEqual(paths(moveItems([{ id: 1, type: 'file', path: '/x/a/' }], '/x/a', '/x/b', 'file')), ['1:/x/b'])
    })

    it('最上層之資料夾: 以/或空字串表示者移動後為新路徑, 移至最上層者之路徑為空字串', function() {
        let items = [{ id: 1, type: 'folder', path: '/' }, { id: 2, type: 'folder', path: '' }, { id: 3, type: 'file', path: '/a' }]
        assert.deepEqual(paths(moveItems(items, '/', '/r')), ['1:/r', '2:/r', '3:/r/a'])
        for (let path of ['/x', '/x/']) {
            assert.deepEqual(paths(moveItems([{ id: 1, type: 'folder', path }, { id: 2, type: 'file', path: '/x/a' }], '/x', '/')), ['1:', '2:/a'])
        }
    })

    it('最上層: 資料夾含全部項目', function() {
        assert.deepEqual(deleteItems(ITEMS, '/'), [])
        assert.deepEqual(paths(moveItems(ITEMS.slice(0, 3), '/', '/r')), ['1:/r/data', '2:/r/data', '3:/r/data/a.txt'])
    })

    it('隨機路徑: 與逐段比對之參考實作一致', function() {
        let rand = genRand(20261229)
        let pick = (ar) => ar[Math.floor(rand() * ar.length)]
        let names = ['data', 'data2', 'data.txt', 'dat', 'a', 'ab', 'a b', '資', '資料', '.', '(a)', '__proto__']
        let genPath = () => '/' + Array.from({ length: 1 + Math.floor(rand() * 3) }, () => pick(names)).join('/')
        let nIn = 0
        let nPrefixOnly = 0
        for (let i = 0; i < 2000; i++) {
            let items = Array.from({ length: 12 }, (v, k) => ({ id: k, type: pick(['folder', 'file']), path: genPath() }))
            let ori = rand() < 0.7 ? pick(items).path : genPath()
            let tar = genPath()
            let type = pick(['folder', 'file'])
            let exp = items.filter((v) => !refIn(v, ori, type))
            nIn += items.length - exp.length
            nPrefixOnly += exp.filter((v) => v.path.startsWith(ori)).length
            assert.deepEqual(ids(deleteItems(items, ori, type)), ids(exp), JSON.stringify({ items, ori, type }))
            assert.deepEqual(moveItems(items, ori, tar, type), items.map((v) => ({ ...v, path: refMove(v, ori, tar, type) })), JSON.stringify({ items, ori, tar, type }))
        }
        assert.ok(nIn > 1000 && nPrefixOnly > 300, `${nIn} ${nPrefixOnly}`) //兩種關係皆足量出現
    })

})
