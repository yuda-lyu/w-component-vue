import assert from 'assert'
import evKeydownActivate, { isPlainKey, evKeyupEnter } from '../src/js/evKeydownActivate.mjs'


//R-KB-ACTIVATE(規則帳本12.2): 自製控制項之啟動鍵(空白鍵走keydown; Enter由選項決定)之判定;
//只處理焦點所在元素本身之事件(anyTarget者除外)、略過修飾鍵與輸入法組字中、阻止預設行為(空白鍵捲動頁面)、按住重複不再啟動
//R-KB-ENTERUP(規則帳本12.2): keyup.enter啟動之守衛; 事件目標須為掛載元素本身(anyTarget者除外), 略過修飾鍵與組字中(isComposing或keyCode 229)


let mkEv = (opt = {}) => {
    let el = {}
    let n = { prevent: 0 }
    let ev = {
        key: ' ',
        target: el,
        currentTarget: el,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        isComposing: false,
        repeat: false,
        preventDefault: () => {
            n.prevent++
        },
        ...opt,
    }
    return { ev, n }
}


//run, 回傳{呼叫次數, 傳入之事件是否為原事件, preventDefault次數}
let run = (evOpt, opt) => {
    let { ev, n } = mkEv(evOpt)
    let calls = []
    evKeydownActivate(ev, (e) => calls.push(e), opt)
    return { calls: calls.length, same: calls.every((e) => e === ev), prevent: n.prevent }
}


describe(`evKeydownActivate`, function() {

    it('空白鍵(key為" "或"Spacebar"): 呼叫一次並阻止預設行為, 傳入原事件', function() {
        for (let key of [' ', 'Spacebar']) {
            assert.deepStrictEqual(run({ key }), { calls: 1, same: true, prevent: 1 }, key)
        }
    })

    it('Enter: 未給enter選項不處理也不阻止預設行為; enter為true時呼叫一次並阻止', function() {
        assert.deepStrictEqual(run({ key: 'Enter' }), { calls: 0, same: true, prevent: 0 })
        assert.deepStrictEqual(run({ key: 'Enter' }, { enter: false }), { calls: 0, same: true, prevent: 0 })
        assert.deepStrictEqual(run({ key: 'Enter' }, { enter: true }), { calls: 1, same: true, prevent: 1 })
    })

    it('其他按鍵(Tab、Escape、a、方向鍵)不處理, 即使給enter', function() {
        for (let key of ['Tab', 'Escape', 'a', 'ArrowDown']) {
            assert.deepStrictEqual(run({ key }, { enter: true }), { calls: 0, same: true, prevent: 0 }, key)
        }
    })

    it('事件目標非掛載元素本身者不處理(不阻止預設行為); anyTarget為true時處理', function() {
        let inner = {}
        assert.deepStrictEqual(run({ target: inner }), { calls: 0, same: true, prevent: 0 })
        assert.deepStrictEqual(run({ target: inner, key: 'Enter' }, { enter: true }), { calls: 0, same: true, prevent: 0 })
        assert.deepStrictEqual(run({ target: inner }, { anyTarget: true }), { calls: 1, same: true, prevent: 1 })
    })

    it('帶Alt、Ctrl、Meta或輸入法組字中: 空白鍵與Enter皆不處理也不阻止預設行為(anyTarget亦同)', function() {
        for (let mod of ['altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
            for (let key of [' ', 'Enter']) {
                let r = run({ key, [mod]: true }, { enter: true, anyTarget: true })
                assert.deepStrictEqual(r, { calls: 0, same: true, prevent: 0 }, `${mod}+${key}`)
            }
        }
    })

    it('按住不放之重複事件: 仍阻止預設行為(不捲動)但不呼叫', function() {
        assert.deepStrictEqual(run({ repeat: true }), { calls: 0, same: true, prevent: 1 })
        assert.deepStrictEqual(run({ key: 'Enter', repeat: true }, { enter: true }), { calls: 0, same: true, prevent: 1 })
    })

    it('isPlainKey: 無修飾鍵且非組字中為true; 任一成立為false; Shift不視為修飾鍵; keyCode 229(輸入法處理中)為false, 其他keyCode照常', function() {
        assert.strictEqual(isPlainKey(mkEv().ev), true)
        assert.strictEqual(isPlainKey(mkEv({ shiftKey: true }).ev), true)
        assert.strictEqual(isPlainKey(mkEv({ keyCode: 13 }).ev), true)
        assert.strictEqual(isPlainKey(mkEv({ keyCode: 229 }).ev), false, 'keyCode 229')
        for (let mod of ['altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
            assert.strictEqual(isPlainKey(mkEv({ [mod]: true }).ev), false, mod)
        }
    })

    it('keyCode 229(輸入法處理中)之空白鍵與Enter不啟動也不阻止預設行為', function() {
        for (let key of [' ', 'Enter']) {
            assert.deepStrictEqual(run({ key, keyCode: 229 }, { enter: true, anyTarget: true }), { calls: 0, same: true, prevent: 0 }, key)
        }
    })

    it('evKeyupEnter: 事件目標為掛載元素本身且非修飾鍵非組字中時呼叫一次並傳入原事件, 不阻止預設行為', function() {
        let { ev, n } = mkEv({ key: 'Enter', keyCode: 13 })
        let calls = []
        evKeyupEnter(ev, (e) => calls.push(e))
        assert.deepStrictEqual({ calls: calls.length, same: calls[0] === ev, prevent: n.prevent }, { calls: 1, same: true, prevent: 0 })
    })

    it('evKeyupEnter: 事件目標非掛載元素本身者不呼叫; anyTarget為true時呼叫; 帶Alt、Ctrl、Meta或組字中一律不呼叫', function() {
        let count = (evOpt, opt) => {
            let n = 0
            evKeyupEnter(mkEv(evOpt).ev, () => n++, opt)
            return n
        }
        assert.strictEqual(count({ target: {} }), 0, '目標非本身')
        assert.strictEqual(count({ target: {} }, { anyTarget: true }), 1, 'anyTarget')
        for (let mod of ['altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
            assert.strictEqual(count({ [mod]: true }, { anyTarget: true }), 0, mod)
        }
        assert.strictEqual(count({ keyCode: 229 }, { anyTarget: true }), 0, 'keyCode 229')
        assert.strictEqual(count({ shiftKey: true }), 1, 'Shift不視為修飾鍵')
    })

})
