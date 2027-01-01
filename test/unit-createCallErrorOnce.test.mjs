import assert from 'assert/strict'
import createCallErrorOnce from '../src/js/createCallErrorOnce.mjs'


//createCallErrorOnce(onError)之契約測試: 產生只通知一次之錯誤通知函數
//
//行為表:
//  O1 第一次呼叫: 於呼叫當下(同步)以相同引數呼叫onError一次, 其後各次皆不呼叫
//  O2 onError拋錯, 或回傳之Promise被拒絕: 不外拋, 不成為未處理之拒絕, 仍視為已通知
//  O3 onError不是函數: 不做任何事
//  O4 通知函數不回傳值


//collect, 執行f並收集其後兩輪事件迴圈內之未處理拒絕
let collect = async (f) => {
    let got = []
    let onUnhandled = (reason) => got.push(reason)
    process.on('unhandledRejection', onUnhandled)
    try {
        f()
        await new Promise((resolve) => setImmediate(resolve))
        await new Promise((resolve) => setImmediate(resolve))
    }
    finally {
        process.off('unhandledRejection', onUnhandled)
    }
    return got
}


describe('createCallErrorOnce', function() {

    it('第一次呼叫時同步以相同引數通知一次, 其後不再通知', function() { //O1, O4
        let calls = []
        let callError = createCallErrorOnce((...args) => calls.push(args))
        let e1 = new Error('e1')
        let m1 = { key: 'a' }
        assert.equal(callError(e1, m1), undefined)
        assert.equal(calls.length, 1)
        assert.equal(calls[0].length, 2)
        assert.ok(calls[0][0] === e1)
        assert.ok(calls[0][1] === m1)
        callError(new Error('e2'), { key: 'b' })
        assert.equal(calls.length, 1)
    })

    for (let [title, mk] of [
        ['拋出Error', (n) => () => {
            n.v++
            throw new Error('boom')
        }],
        ['拋出null', (n) => () => {
            n.v++
            throw null //eslint-disable-line no-throw-literal
        }],
        ['回傳之Promise被拒絕', (n) => () => {
            n.v++
            return Promise.reject(new Error('rejected-by-test'))
        }],
        ['為async且延後才拒絕', (n) => async () => {
            n.v++
            await null
            throw new Error('rejected-by-test')
        }],
        ['回傳讀取then即拋錯之物件', (n) => () => {
            n.v++
            return Object.defineProperty({}, 'then', {
                get: () => {
                    throw new Error('then-getter')
                },
            })
        }],
    ]) {
        it(`onError${title}: 不外拋, 不留未處理之拒絕, 其後不再通知`, async function() { //O2
            let n = { v: 0 }
            let callError = createCallErrorOnce(mk(n))
            let got = await collect(() => {
                callError(new Error('e1'), {})
                callError(new Error('e2'), {})
            })
            assert.equal(n.v, 1)
            assert.equal(got.length, 0)
        })
    }

    it('onError不是函數: 不做任何事', function() { //O3
        for (let v of [undefined, null, 'x', {}, 5]) {
            assert.equal(createCallErrorOnce(v)(new Error('e'), {}), undefined)
        }
    })

})
