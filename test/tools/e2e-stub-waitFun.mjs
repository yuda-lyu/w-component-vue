//e2e-stub-waitFun: 測試用替身waitFun(以webpack alias取代wsemi/src/waitFun.mjs, 見e2e-scrollyCoreOverlap.test.mjs)
//  行為: 先以真實waitFun等條件成立, 其後依呼叫序號(自0起, 同一頁面內累計)等window.__waitGates__[序號].promise(閘門)放行或拒絕才回傳, 供測試以事件決定性地延長與排序「待套用」之期間;
//        未設閘門之序號與真實waitFun相同(閘門之promise被拒絕時, 本函數亦以同一錯誤拒絕)
//  window.__waitCalls__: 已呼叫次數; window.__waitDone__: 已通過閘門而正常返回之序號(依序); window.__waitFailed__: 閘門被拒絕而拋錯之序號(依序)
//  返回(或拋錯)後呼叫端之續行於其後之微任務內執行, 測試以上列紀錄為事件依據, 不以固定睡眠判定
import realWaitFun from '../../node_modules/wsemi/src/waitFun.mjs'


let n = 0


function push(key, k) {
    if (!window[key]) {
        window[key] = []
    }
    window[key].push(k)
}


export default async function waitFun(fun, opt) {
    let k = n
    n++
    window.__waitCalls__ = n
    await realWaitFun(fun, opt)
    let gate = window.__waitGates__ ? window.__waitGates__[k] : null
    if (gate) {
        try {
            await gate.promise
        }
        catch (err) {
            push('__waitFailed__', k)
            throw err
        }
    }
    push('__waitDone__', k)
}
