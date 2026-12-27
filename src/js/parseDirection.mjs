import get from 'lodash-es/get.js'
import isstr from 'wsemi/src/isstr.mjs'
import numOr from './numOr.mjs'


function parseDirection(obj, opt = {}) {

    //def
    let def = get(opt, 'def', '')

    //type
    let type = get(opt, 'type', '')
    if (type !== 'num' && type !== 'text') {
        type = 'num'
    }

    //pick, 取鍵值, 無效者視同未給而用vd; 數字類之數字字串轉為數字
    let pick = (key, vd) => {
        let v = get(obj, key)
        if (type === 'num') {
            return numOr(v, vd)
        }
        return isstr(v) ? v : vd
    }

    //四方向, h與v為兩向共用, 個別方向優先
    let h = pick('h', def)
    let v = pick('v', def)
    let left = pick('left', h)
    let right = pick('right', h)
    let top = pick('top', v)
    let bottom = pick('bottom', v)

    //r
    let r = { left, right, top, bottom }

    return r
}


export default parseDirection
