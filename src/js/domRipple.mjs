import get from 'lodash-es/get.js'
import isestr from 'wsemi/src/isestr.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import genID from 'wsemi/src/genID.mjs'
import _domRipple from 'wsemi/src/domRipple.mjs'
import convertColor from './convertColor.mjs'
import numOr from './numOr.mjs'


function domRipple(opt = {}) {
    let kpEv = {}

    function bind(el, binding, vnode) {
        // console.log('bind', 'el', el, 'binding', binding, 'vnode', vnode)

        //id
        let id = `r${genID()}`
        el.setAttribute('ev-ripple', id)

        //ev, value為目前之設定, 點擊當下才讀取; 未給設定亦掛監聽, 使其後才給者(如按鈕由載入中改為可用)第一次點擊即有效
        //  於捕獲階段先記下設定: 同元素之點擊處理可能使設定改變(如按下後轉為載入中), 且其重繪會先於此處之監聽執行, 該次點擊仍須依點擊當下之設定
        let ev = {
            value: get(binding, 'value'),
            valueClick: undefined,
            capture: () => {
                ev.valueClick = ev.value
            },
            click: (e) => {
                ripple(e, ev.valueClick)
            },
        }

        //addEventListener
        el.addEventListener('click', ev.capture, true)
        el.addEventListener('click', ev.click, false)

        //save
        kpEv[id] = ev

    }

    function update(el, binding) {
        // console.log('update', 'el', el, 'binding', binding)

        //只換設定而不重掛監聽, 滑鼠移入等樣式變更亦會觸發update, 重掛會使第一次點擊無漣漪
        let ev = kpEv[el.getAttribute('ev-ripple')]
        if (ev) {
            ev.value = get(binding, 'value')
        }

    }

    function unbind(el) {
        // console.log('unbind', 'el', el)

        //id
        let id = el.getAttribute('ev-ripple')

        //removeEventListener
        let ev = kpEv[id]
        if (ev) {
            el.removeEventListener('click', ev.capture, true)
            el.removeEventListener('click', ev.click, false)
            delete kpEv[id]
        }

        //remove attr
        el.setAttribute('ev-ripple', null)

    }

    function ripple(e, value) {

        //check
        if (!iseobj(value)) {
            return
        }

        //color, 若不給顏色則不使用
        let color = get(value, 'color')
        if (!isestr(color)) {
            return
        }
        color = convertColor(color)

        //timeDuration
        let timeDuration = numOr(get(value, 'timeDuration'), 1000, { use: 'timer' })

        //domRipple
        _domRipple(e.currentTarget, e, { color, timeDuration })

    }

    return {
        bind,
        update,
        unbind,
    }
}


export default domRipple
