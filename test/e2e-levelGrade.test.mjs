import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-levelGrade: WLevelGrade之箭頭位置(JSDoc: 於value所在級距keyLow<=value<=keyUp之左側顯示箭頭)
//  value不是有效數字者不顯示箭頭; 有給而不是數字之上下限, 該級距不參與判定
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包


let NAME = 'e2e-levelGrade'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    let browser = null
    let page = null
    let logs = null

    before(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-levelGrade.mjs', { srcDir: SRC })
        browser = await launchBrowser()
        let r = await openPage(browser, bundle)
        page = r.page
        logs = r.logs
    })

    after(async function() {
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })

    //arrows, 各value之箭頭列序
    let arrows = async (values, levels, props) => {
        let out = []
        for (let v of values) {
            out.push(await page.evaluate(async ([a, b, c]) => {
                await window.mountCase(a, b, c)
                return window.rowsWithArrow()
            }, [v, levels, props]))
        }
        return out
    }

    let levels = [{ low: -10, up: -1 }, { low: 0, up: 5 }, { low: 5, up: 10 }, { low: 10, up: 100 }]

    it('有效數字與數字字串: 箭頭於所在級距, 上下限皆含, 重疊處取前者; 範圍外不顯示', async function() {
        assert.deepStrictEqual(await arrows([-10, -1, -0.5, 0, 5, 5.5, 10, 100, 100.1, '0', '7', ' 50 ', '-3'], levels), [[0], [0], [], [1], [1], [2], [2], [3], [], [1], [2], [3], [0]])
        assert.deepStrictEqual(logs.pageerror, [])
    })

    it('value為null、undefined、空字串、空白、布林、NaN、非數字字串、無限值: 不顯示箭頭', async function() {
        let vs = [null, '#undefined', '', ' ', false, true, '#NaN', 'abc', '5px', '#Infinity', '#-Infinity']
        assert.deepStrictEqual(await arrows(vs, levels), vs.map(() => []))
        assert.deepStrictEqual(await arrows([null], [{ min: 0, max: 5 }], { keyLow: 'min', keyUp: 'max' }), [[]])
    })

    it('上下限有給而不是數字: 該級距不參與判定, 其他級距照常', async function() {
        for (let bad of [null, '', 'abc', false, '#NaN']) {
            assert.deepStrictEqual(await arrows([0, 3, 8], [{ low: bad, up: 5 }, { low: 0, up: 4 }, { low: 6, up: 9 }]), [[1], [1], [2]], `low=${bad}`)
            assert.deepStrictEqual(await arrows([-3, 0, 8], [{ low: -5, up: bad }, { low: -4, up: 4 }, { low: 6, up: 9 }]), [[1], [1], [2]], `up=${bad}`)
        }
    })

    it('上下限為數字字串、Infinity者照常; 未給者視為0', async function() {
        assert.deepStrictEqual(await arrows([3, 1e9, -1e9], [{ low: '0', up: '5' }, { low: 5, up: '#Infinity' }, { low: '#-Infinity', up: 0 }]), [[0], [1], [2]])
        assert.deepStrictEqual(await arrows([3, -3], [{ up: 5 }, { low: -5 }]), [[0], [1]])
        assert.deepStrictEqual(await arrows([0.5, 0], [{ low: -5 }, { up: 5 }]), [[1], [0]])
        assert.deepStrictEqual(await arrows([3], [{ min: 0, max: 5 }], { keyLow: 'min', keyUp: 'max' }), [[0]])
    })

})
