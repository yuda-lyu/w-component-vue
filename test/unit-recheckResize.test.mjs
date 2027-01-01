import fs from 'fs'
import path from 'path'
import assert from 'assert/strict'
import recheckResize from '../src/js/recheckResize.mjs'


//unit-recheckResize: 尺寸事件待送期間元素尺寸又改變者, 於其恢復為所報之尺寸後再處理一次(規則帳本二十五: R-SIZE-RECHECK)
//  以替身之requestAnimationFrame與setTimeout逐步推進, 不等待真實時間; 真瀏覽器之先後(偵測器於繪製前比較尺寸)由e2e-resizeRace驗證
//  替身缺少者: 真實之繪製與ResizeObserver, 故本檔只驗「何時再看、看到什麼即執行或停止」
//  呼叫處之守門以讀取原始碼驗證站點全集, 各站點之效果由e2e-resizeRace以真瀏覽器驗證


describe('unit-recheckResize', function() {

    let oriRaf = null
    let oriTimeout = null
    let rafs = []
    let timers = []
    let calls = []
    beforeEach(function() {
        oriRaf = globalThis.requestAnimationFrame
        oriTimeout = globalThis.setTimeout
        rafs = []
        timers = []
        calls = []
        globalThis.requestAnimationFrame = (f) => rafs.push(f)
        globalThis.setTimeout = (f, ms) => timers.push({ f, ms })
    })
    afterEach(function() {
        globalThis.setTimeout = oriTimeout
        if (oriRaf === undefined) {
            delete globalThis.requestAnimationFrame
        }
        else {
            globalThis.requestAnimationFrame = oriRaf
        }
    })

    //frame, 推進一幀之繪製; task, 執行已到期之巨任務; step, 一幀加其後之巨任務
    let frame = () => rafs.splice(0).forEach((f) => f())
    let task = () => timers.splice(0).forEach(({ f }) => f())
    let step = () => {
        frame()
        task()
    }
    let pending = () => rafs.length + timers.length

    //mk, 元素當下為w x h, 事件所報為rw x rh
    let mk = (w, h, rw, rh) => {
        let ele = { offsetWidth: w, offsetHeight: h }
        return { ele, msg: { ele, snew: { offsetWidth: rw, offsetHeight: rh } } }
    }
    let set = (ele, w, h) => {
        ele.offsetWidth = w
        ele.offsetHeight = h
    }

    it('送達時之尺寸與所報者相同: 不排定亦不執行', function() {
        let { msg } = mk(100, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        assert.equal(pending(), 0)
        assert.deepEqual(calls, [])
    })

    it('送達時之尺寸不同, 下一幀繪製後已恢復: 執行一次, 於繪製後之巨任務(非requestAnimationFrame內)', function() {
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        assert.equal(pending(), 1)
        set(ele, 100, 20)
        frame()
        assert.deepEqual(calls, [], '繪製前不執行')
        assert.deepEqual(timers.map((t) => t.ms), [0])
        task()
        assert.deepEqual(calls, [1])
        assert.equal(pending(), 0, '執行後不再排定')
    })

    for (let [name, a, b] of [['只有寬不同', [50, 20], [100, 20]], ['只有高不同', [100, 9], [100, 20]], ['寬高互換', [20, 100], [100, 20]]]) {
        it(`${name}者視為不同`, function() {
            let { ele, msg } = mk(...a, ...b)
            recheckResize({}, 'k', msg, () => calls.push(1))
            assert.equal(pending(), 1)
            set(ele, ...b)
            step()
            assert.deepEqual(calls, [1])
        })
    }

    it('數字之接合不使不同之尺寸相同(1x11與11x1)', function() {
        let { msg } = mk(1, 11, 11, 1)
        recheckResize({}, 'k', msg, () => calls.push(1))
        assert.equal(pending(), 1)
    })

    it('一幀後尺寸未變: 停止, 由偵測器之事件處理', function() {
        let { msg } = mk(50, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        step()
        assert.deepEqual(calls, [])
        assert.equal(pending(), 0)
    })

    it('持續改變中者逐幀再看, 恢復時執行一次', function() {
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        for (let w of [60, 70, 80]) {
            set(ele, w, 20)
            step()
            assert.deepEqual(calls, [])
            assert.equal(pending(), 1, `${w}`)
        }
        set(ele, 100, 20)
        step()
        assert.deepEqual(calls, [1])
        assert.equal(pending(), 0)
    })

    it('持續改變後停在他值: 停止而不執行', function() {
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        set(ele, 60, 20)
        step()
        step()
        assert.deepEqual(calls, [])
        assert.equal(pending(), 0)
    })

    it('同一處理點有較新之事件: 先前排定者作廢, 較新者照常', function() {
        let vo = {}
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize(vo, 'k', msg, () => calls.push('old'))
        recheckResize(vo, 'k', { ele, snew: { offsetWidth: 100, offsetHeight: 20 } }, () => calls.push('new'))
        set(ele, 100, 20)
        step()
        assert.deepEqual(calls, ['new'])
    })

    it('較新之事件送達時尺寸即與所報者相同: 先前排定者亦作廢', function() {
        let vo = {}
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize(vo, 'k', msg, () => calls.push('old'))
        recheckResize(vo, 'k', { ele, snew: { offsetWidth: 50, offsetHeight: 20 } }, () => calls.push('new'))
        set(ele, 100, 20)
        step()
        assert.deepEqual(calls, [])
    })

    it('不同處理點、不同元件各自獨立', function() {
        let vo = {}
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize(vo, 'a', msg, () => calls.push('a'))
        recheckResize(vo, 'b', msg, () => calls.push('b'))
        recheckResize({}, 'a', msg, () => calls.push('c'))
        set(ele, 100, 20)
        step()
        assert.deepEqual(calls, ['a', 'b', 'c'])
    })

    it('等待期間元件已銷毀: 不執行', function() {
        let vo = {}
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize(vo, 'k', msg, () => calls.push(1))
        set(ele, 100, 20)
        vo._isDestroyed = true
        step()
        assert.deepEqual(calls, [])
        assert.equal(pending(), 0)
    })

    for (let [name, msg] of [['未給事件物件', undefined], ['事件物件為null', null], ['無ele(視窗事件)', { snew: { offsetWidth: 1, offsetHeight: 1 } }], ['無snew', { ele: { offsetWidth: 1, offsetHeight: 1 } }]]) {
        it(`${name}: 不動作, 亦不使先前排定者作廢`, function() {
            let vo = {}
            let m = mk(50, 20, 100, 20)
            recheckResize(vo, 'k', m.msg, () => calls.push(1))
            recheckResize(vo, 'k', msg, () => calls.push(2))
            assert.equal(pending(), 1)
            set(m.ele, 100, 20)
            step()
            assert.deepEqual(calls, [1])
        })
    }

    it('環境無requestAnimationFrame者以計時器代替, 結果相同', function() {
        delete globalThis.requestAnimationFrame
        let { ele, msg } = mk(50, 20, 100, 20)
        recheckResize({}, 'k', msg, () => calls.push(1))
        assert.deepEqual(timers.map((t) => t.ms), [16])
        set(ele, 100, 20)
        task()
        assert.deepEqual(calls, [])
        task()
        assert.deepEqual(calls, [1])
    })

    //SITES, 站點全集(規則帳本二十五之處理方式表): 讀取其他元素或當下尺寸之處理函式, 傳入元件、處理點、事件物件與再處理之函數
    let SITES = {
        'components/WBadge.vue': [`vo, 'badge', msg, vo.updatePadding`],
        'components/WColorSelect.vue': [`vo, 'content', msg, vo.adjustMaxHeight`],
        'components/WDialog.vue': [`vo, 'panel', msg, () => { vo.resizePanel(msg) }`, `vo, 'head', msg, () => { vo.updateTitleWidth('resizeHead') }`],
        'components/WListExpand.vue': [`vo, 'root', msg, () => { vo.resize(msg) }`],
        'components/WListExpandItem.vue': [`vo, 'content', msg, () => { vo.resizeContent(msg) }`],
        'components/WListHorizontal.vue': [`vo, 'root', msg, vo.updateBorderBottom`],
        'components/WListVertical.vue': [`vo, 'root', msg, () => { vo.resize(msg) }`],
        'components/WPanelScale.vue': [`vo, 'tar', msg, vo.fitSize`],
        'components/WPanelScrollyCore.vue': [`vo, 'shell', msg, vo.updateContentSize`, `vo, 'content', msg, () => { vo.resizeContent(msg) }`],
        'components/WSlider.vue': [`vo, 'popper', msg, () => { vo.updatePopper() }`],
        'components/WTextareaCore.vue': [`vo, 'root', msg, vo.updateHeight`],
        'js/buildPopper.mjs': [`vo, 'popper', msg, update`],
    }

    //callsOf, 原始碼內對recheckResize之呼叫, 取括號內之引數並把連續空白併為一個; 函數本身之宣告不計
    let callsOf = (s) => {
        let rs = []
        for (let m of s.matchAll(/(function )?\brecheckResize\(/g)) {
            if (m[1]) {
                continue
            }
            let i = m.index + m[0].length
            let n = 1
            let j = i
            for (; n > 0 && j < s.length; j++) {
                n += s[j] === '(' ? 1 : (s[j] === ')' ? -1 : 0)
            }
            rs.push(s.slice(i, j - 1).replace(/\s+/g, ' ').trim())
        }
        return rs
    }

    it('呼叫處與站點全集相同, 同一元件之各處理點名稱不重複', function() {

        //自測: 巢狀括號、跨行與宣告
        assert.deepEqual(callsOf(`recheckResize(vo, 'a', msg, () => {\n  vo.f(msg)\n})\nfunction recheckResize(vo) {}`), [`vo, 'a', msg, () => { vo.f(msg) }`])

        let src = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : path.resolve('src')
        let got = {}
        let n = 0
        for (let d of ['components', 'js']) {
            for (let f of fs.readdirSync(path.join(src, d))) {
                if (!/\.(vue|mjs)$/.test(f)) {
                    continue
                }
                n++
                let rs = callsOf(fs.readFileSync(path.join(src, d, f), 'utf8'))
                if (rs.length > 0) {
                    got[`${d}/${f}`] = rs
                }
            }
        }
        assert.ok(n > 100, `讀取之檔數過少: ${n}`)
        assert.deepEqual(got, SITES)
        for (let [f, rs] of Object.entries(SITES)) {
            let keys = rs.map((r) => r.split(',')[1].trim())
            assert.equal(new Set(keys).size, keys.length, f)
        }
    })

})
