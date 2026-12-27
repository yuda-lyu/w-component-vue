import get from 'lodash-es/get.js'
import chkValue from 'wsemi/src/chkValue.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import isfun from 'wsemi/src/isfun.mjs'


//verifyInputValue: 輸入框(WTextCore、WTextIntCore)之值檢測, 本套件之type詞彙與錯誤訊息之單一擁有者(規則帳本七)
//  回傳{ value, err, errmsg }; 有效時value即輸入值本身(數字字串不轉為number, v-model之值型別不變)、errmsg為''
//  無效時value依type回''、0或null, errmsg為本元件之UI文字; 判定用wsemi之chkValue
//  type為'custom'時由opt.funCustom判定, 設定錯誤(未給函數、回傳形狀不合)拋錯


//num, 數字類之判定: 有效數字(數值或數字字串), opt限定整數與上下界(含端點)
let num = (opt) => (v) => chkValue(v, 'N2', 'value', opt).ok


//rules, type -> 判定(check)、無效時之取值(bad)與錯誤訊息(msg)
let rules = new Map([
    ['any', { check: (v) => isstr(v) || chkValue(v, 'N3', 'value').ok, bad: '', msg: '需要為字串或數字' }],
    ['isstr', { check: (v) => chkValue(v, 'S2', 'value').ok, bad: '', msg: '需要為字串' }],
    ['isnum', { check: num(), bad: 0, msg: '需要為數字' }],
    ['isp0num', { check: num({ min: 0 }), bad: 0, msg: '需要為含0的正浮點數' }],
    ['isn0num', { check: num({ max: 0 }), bad: 0, msg: '需要為含0的負浮點數' }],
    ['isint', { check: num({ int: true }), bad: 0, msg: '需要為整數' }],
    ['ispint', { check: num({ int: true, min: 1 }), bad: 0, msg: '需要為不含0正整數' }],
    ['isp0int', { check: num({ int: true, min: 0 }), bad: 0, msg: '需要為含0正整數' }],
    ['isnint', { check: num({ int: true, max: -1 }), bad: 0, msg: '需要為不含0負整數' }],
    ['isn0int', { check: num({ int: true, max: 0 }), bad: 0, msg: '需要為含0負整數' }],
])


//markHandled, v為原生Promise時掛上空之拒絕處理; 其他值呼叫Promise.prototype.then即拋TypeError, 忽略
function markHandled(v) {
    try {
        Promise.prototype.then.call(v, undefined, () => {})
    }
    catch (err) {
        //v非原生Promise
    }
}


//verifyByCustom, 由使用端之funCustom判定, 回傳須含err(布林)、errmsg(err為true時須為非空字串)、value(數字或字串)
function verifyByCustom(value, funCustom) {
    if (!isfun(funCustom)) {
        throw new Error(`invalid opt.funCustom: must be a function when type is 'custom'`)
    }
    let r = funCustom(value)
    markHandled(r) //async函數回傳之Promise無err鍵而由下一行拋固定訊息, 其拒絕一併忽略
    if (!isbol(get(r, 'err'))) { //未回傳(undefined)、null等亦由此拋固定訊息
        throw new Error(`invalid return.err: must be a boolean when type is 'custom'`)
    }
    if (r.err && !isestr(r.errmsg)) {
        throw new Error(`invalid return.errmsg: must be a non-empty string when return.err is true and type is 'custom'`)
    }
    if (!isnum(r.value) && !isstr(r.value)) {
        throw new Error(`invalid return.value: must be a number or a string when type is 'custom'`)
    }
    return { value: r.value, err: r.err, errmsg: r.errmsg }
}


function verifyInputValue(value, type, opt) {

    if (type === 'custom') {
        return verifyByCustom(value, get(opt, 'funCustom'))
    }

    //prop之type宣告為String; 仍給函數者以其回傳值為value且不判錯
    if (isfun(type)) {
        return { value: type(value), err: false, errmsg: '' }
    }

    let rule = rules.get(type)
    if (rule === undefined) {
        return { value: null, err: true, errmsg: '需要指定驗證類型' }
    }
    if (!rule.check(value)) {
        return { value: rule.bad, err: true, errmsg: rule.msg }
    }
    return { value, err: false, errmsg: '' }
}


export default verifyInputValue
