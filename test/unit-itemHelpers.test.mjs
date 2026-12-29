import assert from 'assert/strict'
import getItemText from '../src/js/getItemText.mjs'
import uniqueKeys from '../src/js/uniqueKeys.mjs'
import cssUrl from '../src/js/cssUrl.mjs'


//選項類元件共用函數之契約測試: getItemText(顯示文字)、uniqueKeys(清單之key)、cssUrl(背景圖網址)


describe('getItemText', function() {

    it('物件取keyText之值, 0與false顯示其文字, 空字串、null、undefined與無此鍵者為空字串', function() {
        let cases = [
            ['abc', 'abc'], ['', ''], [0, '0'], [-1.5, '-1.5'], [NaN, 'NaN'], [false, 'false'], [true, 'true'], [null, ''], [undefined, ''],
        ]
        for (let [v, e] of cases) {
            assert.equal(getItemText({ id: 1, t: v }, 't'), e, String(v))
        }
        assert.equal(getItemText({ id: 1 }, 't'), '')
        assert.equal(getItemText({}, 't'), '')
    })

    it('不是物件者取項目本身', function() {
        assert.equal(getItemText('abc', 't'), 'abc')
        assert.equal(getItemText(0, 't'), '0')
        assert.equal(getItemText(false, 't'), 'false')
        assert.equal(getItemText(null, 't'), '')
        assert.equal(getItemText(undefined, 't'), '')
    })

    it('值為物件或陣列者原樣回傳', function() {
        let v = { a: 1 }
        assert.ok(getItemText({ t: v }, 't') === v)
    })

})


describe('uniqueKeys', function() {

    it('無重複者與輸入相同, 不改型別', function() {
        assert.deepEqual(uniqueKeys(['a', 'b', 3]), ['a', 'b', 3])
        assert.deepEqual(uniqueKeys([]), [])
    })

    it('重複者第一個維持原值, 其後加上第幾次出現', function() {
        assert.deepEqual(uniqueKeys(['a', 'b', 'a', 'a', 'b']), ['a', 'b', 'a(2)', 'a(3)', 'b(2)'])
    })

    it('避開清單內既有之key, 不論其位於前或後', function() {
        assert.deepEqual(uniqueKeys(['a', 'a', 'a(2)']), ['a', 'a(3)', 'a(2)'])
        assert.deepEqual(uniqueKeys(['a(2)', 'a', 'a', 'a']), ['a(2)', 'a', 'a(3)', 'a(4)'])
        assert.deepEqual(uniqueKeys(['a', 'a', 'a(2)', 'a(2)']), ['a', 'a(3)', 'a(2)', 'a(2)(2)'])
    })

    it('數字與其文字視為相同, 內建成員名之key照常處理', function() {
        assert.deepEqual(uniqueKeys([1, '1']), [1, '1(2)'])
        assert.deepEqual(uniqueKeys(['constructor', '__proto__', 'constructor']), ['constructor', '__proto__', 'constructor(2)'])
    })

    it('不改動輸入', function() {
        let ks = ['a', 'a']
        uniqueKeys(ks)
        assert.deepEqual(ks, ['a', 'a'])
    })

})


describe('cssUrl', function() {

    it('一般網址以雙引號包住, 單引號、空白、括號與中文原樣保留', function() {
        assert.equal(cssUrl('/img/a.png'), 'url("/img/a.png")')
        assert.equal(cssUrl(`/img/O'Brien (1) 圖.png`), `url("/img/O'Brien (1) 圖.png")`)
    })

    it('雙引號、反斜線、換行類字元與分號以十六進位跳脫, 每一處皆處理', function() {
        assert.equal(cssUrl('a"b"c'), 'url("a\\22 b\\22 c")')
        assert.equal(cssUrl('a\\b'), 'url("a\\5c b")')
        assert.equal(cssUrl('a\nb\rc\fd'), 'url("a\\a b\\d c\\c d")')
        assert.equal(cssUrl('data:x;y'), 'url("data:x\\3b y")')
    })

})
