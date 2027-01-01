import assert from 'assert/strict'
import domMutation from '../src/js/domMutation.mjs'


//unit-domMutation: v-dommutation於瀏覽器不接受其設定時之警告(以假MutationObserver拋出各種值; 真瀏覽器之無效設定見e2e-domDirectives)
//  規格: 設定無效時警告並視為停用, 警告含錯誤之訊息; 拋出者不是Error時亦取得其文字, 綁定與解除皆不拋錯


//mkEle, 只有指令所需屬性存取之假元素
let mkEle = () => {
    let attrs = {}
    return {
        nodeType: 1,
        setAttribute: (k, v) => {
            attrs[k] = String(v)
        },
        getAttribute: (k) => (k in attrs ? attrs[k] : null),
    }
}


describe('unit-domMutation', function() {

    let oriMO = globalThis.MutationObserver
    let oriWarn = console.warn
    let warns = []
    beforeEach(function() {
        warns = []
        console.warn = (...args) => {
            warns.push(args.join(' '))
        }
    })
    afterEach(function() {
        console.warn = oriWarn
        if (oriMO === undefined) {
            delete globalThis.MutationObserver
        }
        else {
            globalThis.MutationObserver = oriMO
        }
    })

    for (let [title, thrown, text] of [
        ['TypeError', new TypeError('bad options'), 'bad options'],
        ['DOMException', new DOMException('dom failed', 'SyntaxError'), 'dom failed'],
        ['字串', 'plain text', 'plain text'],
        ['讀取message即拋錯之物件', Object.defineProperty({}, 'message', {
            get: () => {
                throw new Error('getter')
            },
        }), '{}'],
    ]) {
        it(`observe拋出${title}: 警告一次並含其文字, 已建立之偵測器停用, 解除綁定不拋錯`, function() {
            let disconnected = 0
            globalThis.MutationObserver = class {
                observe() {
                    throw thrown
                }

                disconnect() {
                    disconnected++
                }
            }
            let d = domMutation()
            let ele = mkEle()
            d.bind(ele, { value: { childList: true } }, { data: { on: { dommutation: () => {} } } })
            assert.deepEqual(warns, [`[v-dommutation] MutationObserver設定無效而不偵測: ${text}`])
            assert.equal(disconnected, 1)
            d.unbind(ele)
        })
    }

})
