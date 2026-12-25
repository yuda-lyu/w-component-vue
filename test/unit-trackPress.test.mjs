import assert from 'assert/strict'
import trackPress from '../src/js/trackPress.mjs'


//unit-trackPress: 按住期間之追蹤, 以EventTarget替身作window, 記錄仍登記中之監聽器


describe('unit-trackPress', function() {

    let org = globalThis.window
    let n = 0
    let calls = []
    let tp = null
    beforeEach(function() {
        n = 0
        calls = []
        let t = new EventTarget()
        let add = t.addEventListener.bind(t)
        let del = t.removeEventListener.bind(t)
        let regs = []
        t.addEventListener = (...a) => {
            assert.equal(a[2], true)
            regs.push(a)
            n = regs.length
            add(...a)
        }
        t.removeEventListener = (...a) => { //同瀏覽器: 名稱、函數、捕獲三者皆同才移除
            regs = regs.filter((r) => !(r[0] === a[0] && r[1] === a[1] && r[2] === a[2]))
            n = regs.length
            del(...a)
        }
        globalThis.window = t
        tp = trackPress((b) => {
            calls.push(b)
        })
    })
    afterEach(function() {
        globalThis.window = org
    })

    //fire, 未給id者事件無pointerId
    let fire = (name, id) => {
        let ev = new Event(name)
        if (id !== undefined) {
            ev.pointerId = id
        }
        globalThis.window.dispatchEvent(ev)
    }

    for (let name of ['pointerup', 'pointercancel']) {
        it(`主鍵按下通知true並登記監聽, 於window發生${name}即通知false並移除全部監聽`, function() {
            tp.press({ button: 0 })
            assert.deepEqual([calls, n], [[true], 2])
            fire(name)
            assert.deepEqual([calls, n], [[true, false], 0])
            fire('pointerup')
            fire('pointercancel')
            assert.deepEqual([calls, n], [[true, false], 0])
        })
    }

    it('觸控筆之橡皮擦端(button為5)同主鍵', function() {
        tp.press({ button: 5 })
        assert.deepEqual([calls, n], [[true], 2])
        fire('pointerup')
        assert.deepEqual([calls, n], [[true, false], 0])
    })

    for (let name of ['pointerup', 'pointercancel']) {

        it(`按住中其他指標之${name}不影響, 該指標者才結束`, function() {
            tp.press({ button: 0, pointerId: 11 })
            fire(name, 12)
            fire(name, 0)
            assert.deepEqual([calls, n], [[true], 2])
            fire(name, 11)
            assert.deepEqual([calls, n], [[true, false], 0])
        })

        it(`兩指皆經press受理: 不重複通知, 不論先後, 全部${name}才結束`, function() {
            for (let ids of [[11, 12], [12, 11]]) {
                calls.length = 0
                tp.press({ button: 0, pointerId: 11 })
                tp.press({ button: 0, pointerId: 12 })
                assert.deepEqual([calls, n], [[true], 2])
                fire(name, ids[0])
                assert.deepEqual([calls, n], [[true], 2])
                fire(name, ids[1])
                assert.deepEqual([calls, n], [[true, false], 0])
            }
        })

        it(`按下或${name}之任一方無pointerId時視為同一指標`, function() {
            tp.press({ button: 0, pointerId: 11 })
            fire(name)
            assert.deepEqual([calls, n], [[true, false], 0])
            tp.press({ button: 0 })
            fire(name, 12)
            assert.deepEqual([calls, n], [[true, false, true, false], 0])
        })

    }

    //ptr, 真實之pointerdown所帶者: isPrimary為true代表按下時無其他同型指標在場
    let ptr = (pointerType, pointerId, isPrimary = true) => ({ button: 0, pointerType, pointerId, isPrimary })

    for (let [type, id0, id1] of [['touch', 11, 12], ['mouse', 1, 1], ['pen', 5, 6]]) {
        it(`${type}之放開事件遺失後再按下: 視同先結束再按下, 其後放開即結束`, function() {
            tp.press(ptr(type, id0))
            tp.press(ptr(type, id1))
            assert.deepEqual([calls, n], [[true, false, true], 2])
            fire('pointerup', id1)
            assert.deepEqual([calls, n], [[true, false, true, false], 0])
        })
    }

    it('兩指之放開事件皆遺失後再按下: 兩指皆不再計入', function() {
        tp.press(ptr('touch', 11))
        tp.press(ptr('touch', 12, false))
        tp.press(ptr('touch', 13))
        assert.deepEqual([calls, n], [[true, false, true], 2])
        fire('pointerup', 13)
        assert.deepEqual([calls, n], [[true, false, true, false], 0])
    })

    it('第二指(isPrimary為false)按下不重複通知, 不論先後, 全部放開才結束', function() {
        for (let ids of [[11, 12], [12, 11]]) {
            calls.length = 0
            tp.press(ptr('touch', 11))
            tp.press(ptr('touch', 12, false))
            assert.deepEqual([calls, n], [[true], 2])
            fire('pointerup', ids[0])
            assert.deepEqual([calls, n], [[true], 2])
            fire('pointerup', ids[1])
            assert.deepEqual([calls, n], [[true, false], 0])
        }
    })

    it('不同pointerType互不影響: 觸控筆按住中手掌按下與放開皆不通知; 手掌之放開事件遺失者只由同型之下一次按下清掉', function() {
        tp.press(ptr('pen', 5))
        tp.press(ptr('touch', 21))
        fire('pointerup', 21)
        tp.press(ptr('touch', 22))
        tp.press(ptr('touch', 23))
        fire('pointerup', 23)
        assert.deepEqual([calls, n], [[true], 2])
        fire('pointerup', 5)
        assert.deepEqual([calls, n], [[true, false], 0])
    })

    it('release後不留先前之指標: 再按下者放開即結束', function() {
        tp.press({ button: 0, pointerId: 11 })
        tp.release()
        tp.press({ button: 0, pointerId: 12 })
        fire('pointerup', 12)
        assert.deepEqual([calls, n], [[true, false, true, false], 0])
    })

    it('無button屬性者視為可按下; 非主鍵按下之指標不計入', function() {
        tp.press({ pointerId: 11 })
        assert.deepEqual([calls, n], [[true], 2])
        tp.press({ button: 2, pointerId: 12 })
        fire('pointerup', 11)
        assert.deepEqual([calls, n], [[true, false], 0])
    })

    it('release提早結束, 重複呼叫無作用; 可再次按下', function() {
        tp.press({ button: 0 })
        tp.release()
        tp.release()
        assert.deepEqual([calls, n], [[true, false], 0])
        tp.press({ button: 0 })
        assert.deepEqual([calls, n], [[true, false, true], 2])
        fire('pointerup')
        assert.deepEqual([calls, n], [[true, false, true, false], 0])
    })

    it('未按住時release無作用; 非主鍵不受理; 按住中再按不重複', function() {
        tp.release()
        tp.press({ button: 1 })
        tp.press({ button: 2 })
        assert.deepEqual([calls, n], [[], 0])
        tp.press({ button: 0 })
        tp.press({ button: 0 })
        assert.deepEqual([calls, n], [[true], 2])
        tp.release()
        assert.deepEqual([calls, n], [[true, false], 0])
    })

})
