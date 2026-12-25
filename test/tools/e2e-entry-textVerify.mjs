import Vue from 'vue'
import WText from '@src/components/WText.vue'
import WTextInt from '@src/components/WTextInt.vue'


//e2e-entry-textVerify: e2e-textVerify.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src)
//  window.mountText(cfg): 掛載WText; cfg.type為type(未給時不傳, 用元件預設), cfg.custom為true時另傳funVerify, cfg有inputAttrs、placeholder或editable時照傳
//    window.setAttrs(obj)於執行中改WText之屬性
//  window.mountInt(cfg): 掛載WTextInt; cfg.value、cfg.valueMax
//  父層比照v-model把input事件之值回寫給value
//  window.events: 父層收到之事件, 每筆為{ name, value, kind, err }, kind為值之型別(null者記'null'); WTextInt之error事件記{ name: 'error', err }


window.events = []


function record(name, value, err) {
    window.events.push({ name, value, kind: value === null ? 'null' : typeof value, err })
}


//funVerify, 'bad'判為錯誤並改值為'x', 其他轉大寫
function funVerify(v) {
    if (v === 'bad') {
        return { value: 'x', err: true, errmsg: 'custom-bad' }
    }
    return { value: String(v).toUpperCase(), err: false, errmsg: '' }
}


function mount(opt) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({ ...opt, el })
}


window.mountText = function(cfg) {
    let attrs = {}
    if (cfg.type !== undefined) {
        attrs.type = cfg.type
    }
    if (cfg.custom) {
        attrs.funVerify = funVerify
    }
    for (let k of ['inputAttrs', 'placeholder', 'editable']) {
        if (k in cfg) {
            attrs[k] = cfg[k]
        }
    }
    mount({
        components: {
            WText,
        },
        template: `
            <div style="padding:20px;">
                <w-text
                    id="t"
                    style="width:300px;"
                    v-bind="attrs"
                    :value="value"
                    @input="onInput"
                    @blur="onBlur"
                ></w-text>
                <button id="other" style="margin-top:40px;">other</button>
            </div>
        `,
        data: function() {
            return {
                attrs,
                value: '',
            }
        },
        methods: {
            onInput: function(v, err) {
                record('input', v, err)
                this.value = v
            },
            onBlur: function(v, err) {
                record('blur', v, err)
            },
        },
    })
}


window.setAttrs = async function(obj) {
    window.vm.attrs = { ...window.vm.attrs, ...obj }
    await window.vm.$nextTick()
}


window.mountInt = function(cfg) {
    mount({
        components: {
            WTextInt,
        },
        template: `
            <div style="padding:20px;">
                <w-text-int
                    id="n"
                    :value="value"
                    :valueMax="valueMax"
                    @input="onInput"
                    @error="onError"
                ></w-text-int>
            </div>
        `,
        data: function() {
            return {
                value: cfg.value,
                valueMax: cfg.valueMax === undefined ? null : cfg.valueMax,
            }
        },
        methods: {
            onInput: function(v) {
                record('input', v, '')
                this.value = v
            },
            onError: function(err) {
                window.events.push({ name: 'error', err })
            },
        },
    })
}
