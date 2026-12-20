import fs from 'fs'
import assert from 'assert'
import kebabCase from 'lodash-es/kebabCase.js'


//unit-componentRegistry: src/components/WComponentVue.vue為toolg/gMergeComps.mjs讀取src/components內之檔自動產生之入口, 內部元件(如WGroupChipScrollCore)亦須匯入並註冊
//  規則同gMergeComps: 排除WComponentVue.vue與demolink.vue; .vue註冊為Vue.component('<kebab-case名>', 名), .mjs註冊為Vue.prototype.$<小寫名去首字>


let DIR = 'src/components/'
let ENTRY = 'WComponentVue.vue'


describe('unit-componentRegistry', function() {

    let text = fs.readFileSync(DIR + ENTRY, 'utf8')
    let files = fs.readdirSync(DIR).filter((f) => f !== ENTRY && f !== 'demolink.vue')

    it('src/components內每個檔皆被匯入並註冊, 入口內無多餘之註冊', function() {
        assert.ok(files.length > 50, `files=${files.length}`)
        assert.ok(files.includes('WGroupChipScrollCore.vue'))

        files.forEach((f) => {
            let name = f.split('.')[0]
            let ext = f.split('.')[1]
            assert.ok(text.includes(`import ${name} from './${f}'`), `未匯入 ${f}`)
            if (ext === 'vue') {
                assert.ok(text.includes(`Vue.component('${kebabCase(name)}', ${name})`), `未註冊 ${f}`)
            }
            else if (ext === 'mjs') {
                assert.ok(text.includes(`Vue.prototype.$${name.toLowerCase().slice(1)} = ${name}`), `未註冊 ${f}`)
            }
            else {
                assert.fail(`未知副檔名 ${f}`)
            }
        })

        //註冊與匯入之筆數各等於檔數(含install函式之結構)
        assert.strictEqual((text.match(/^\s+Vue\.(component\(|prototype\.\$)/gm) || []).length, files.length)
        assert.strictEqual((text.match(/^import \w+ from '\.\/[\w.]+'$/gm) || []).length, files.length)
        assert.ok(/let WComponentVue = \{\s+install: function\(Vue\) \{/.test(text))
    })

})
