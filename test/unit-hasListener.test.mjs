import assert from 'assert/strict'
import fs from 'fs'
import path from 'path'
import hasListener from '../src/js/hasListener.mjs'


//unit-hasListener: 元件判斷父元件是否監聽事件之共用函數(src/js/hasListener.mjs)
//  規格: 認得once、capture、passive修飾之監聽; 其他事件與名稱只是部分相同者不算; 處理函數為undefined或null者視為未監聽
//  各站點實際掛載而以@error.once等監聽之案另見unit-imageError、e2e-explorerError


let NAME = 'unit-hasListener'


describe(NAME, function() {

    let f = () => {}
    let has = (listeners, name = 'error') => hasListener({ $listeners: listeners }, name)

    it('一般監聽與各修飾之組合(Vue編譯後之鍵名)', function() {
        for (let key of ['error', '~error', '!error', '&error', '~!error', '&~error', '&!error', '&~!error']) {
            assert.equal(has({ [key]: f }), true, key)
            assert.equal(has({ click: f, [key]: f }), true, key)
        }
    })

    it('多個處理函數(陣列)視為有監聽', function() {
        assert.equal(has({ error: [f, f] }), true)
    })

    it('未監聽、監聽其他事件、名稱只是部分相同者, 皆不算', function() {
        for (let listeners of [{}, { click: f }, { errors: f }, { 'update:error': f }, { 'my-error': f }, { '~errors': f }, { Error: f }]) {
            assert.equal(has(listeners), false, Object.keys(listeners).join())
        }
    })

    it('處理函數為undefined或null者視為未監聽; 另有有效者則為有監聽', function() {
        assert.equal(has({ error: undefined }), false)
        assert.equal(has({ '~error': null }), false)
        assert.equal(has({ 'error': undefined, '~error': f }), true)
    })

    it('判斷是否監聽之處一律經本函數, 不直接讀取$listeners之事件', function() { //守門
        let files = []
        for (let fd of ['src/components', 'src/js']) {
            for (let name of fs.readdirSync(fd)) {
                files.push(path.join(fd, name).replaceAll('\\', '/'))
            }
        }
        let read = files.filter((v) => /\.(vue|mjs)$/.test(v)).map((v) => [v, fs.readFileSync(v, 'utf8')])
        assert.ok(read.length > 100, `前提: 讀到${read.length}檔`)
        let re = /\$listeners\s*(\.|\[|&&|\?)/
        assert.equal(re.test('if (!vo.$listeners.error) {'), true, '前提: 樣式認得直接讀取')
        assert.deepEqual(read.filter(([, s]) => re.test(s)).map(([v]) => v), [])
        assert.deepEqual(read.filter(([, s]) => /hasListener\(vo, /.test(s)).map(([v]) => v), [
            'src/components/WExplorer.vue',
            'src/components/WImageCascading.vue',
            'src/components/WImageLazy.vue',
            'src/js/emitImageError.mjs',
            'src/js/hasListener.mjs',
        ])
    })

})
