import assert from 'assert/strict'
import calcFlatLayout, { rows } from '../src/js/colorSelectLayout.mjs'


//unit-colorSelectLayout: 選色器直式版面之尺寸換算
//  工具列各項之寬由本檔依版面定義另行合計, 不取自被測物


//toolItems, 工具列各項寬合計: 切換群組(兩圖示各加8, 外框與內距共6)、間隔8、取色鈕、間隔8、兩色塊加框線
let toolItems = (r) => (2 * (r.iconSize + 8) + 6) + 8 + (r.iconSize + 8) + 8 + (2 * r.blockSize + 2 * r.blockBorderWidth)


describe('unit-colorSelectLayout', function() {

    it('建議用法size為224、space為12、colorBlockSize為22: 外寬250、高476', function() {
        let r = calcFlatLayout({ size: 224, space: 12, colorBlockSize: 22, colorBlockBorderWidth: 1, menuIconSize: 20 })
        assert.deepEqual(r, {
            contentWidth: 224,
            space: 12,
            padding: 12,
            iconSize: 20,
            blockBorderWidth: 1,
            blockSize: 22,
            surfaceHeight: 150,
            toolHeight: 28,
            sliderWidth: 150,
            width: 250,
            height: 476,
        })
    })

    it('未給或無效者取預設, 數字字串同數字', function() {
        let def = calcFlatLayout({ size: 200, space: 10, colorBlockSize: 20, colorBlockBorderWidth: 1, menuIconSize: 20 })
        assert.deepEqual([def.contentWidth, def.space, def.blockSize, def.blockBorderWidth, def.iconSize], [200, 10, 20, 1, 20])
        assert.deepEqual(calcFlatLayout({}), def)
        for (let v of [null, undefined, '', 'abc', NaN, Infinity, true, -1]) {
            assert.deepEqual(calcFlatLayout({ size: v, space: v, colorBlockSize: v, colorBlockBorderWidth: v, menuIconSize: v }), def, String(v))
        }
        assert.deepEqual(calcFlatLayout({ size: 0 }), def)
        assert.deepEqual(calcFlatLayout({ size: '224', space: '12' }), calcFlatLayout({ size: 224, space: 12 }))
    })

    it('色域高為內容寬之0.67倍並四捨五入', function() {
        assert.deepEqual([200, 224, 225, 226].map((size) => calcFlatLayout({ size }).surfaceHeight), [134, 150, 151, 151]) //150.08、150.75、151.42
    })

    it('下限與夾值: 內容寬至少160, 內距至少8, 圖示與色塊於放不下時縮小', function() {
        assert.equal(calcFlatLayout({ size: 159 }).contentWidth, 160)
        assert.equal(calcFlatLayout({ size: 161 }).contentWidth, 161)
        let r = calcFlatLayout({ space: 0 })
        assert.deepEqual([r.space, r.padding], [0, 8])
        assert.deepEqual([calcFlatLayout({ space: 9 }).padding, calcFlatLayout({ space: 0, size: 160 }).width], [9, 178])
        //內容寬200: 圖示上限floor(136/3)為45, 此時色塊上限floor((200-135-46-2)/2)為8
        r = calcFlatLayout({ menuIconSize: 200, colorBlockSize: 200 })
        assert.deepEqual([r.iconSize, r.blockSize, r.toolHeight], [45, 8, 53])
        r = calcFlatLayout({ colorBlockSize: 200 })
        assert.deepEqual([r.blockSize, r.toolHeight], [46, 48])
        assert.deepEqual([calcFlatLayout({ colorBlockSize: 0 }).blockSize, calcFlatLayout({ menuIconSize: 0 }).iconSize], [0, 0])
        assert.equal(calcFlatLayout({ size: 1 }).contentWidth, 160) //大於0即有效
        //圖示上限為floor((W-64)/3), 取整除與差1兩處
        assert.deepEqual([199, 201].map((size) => calcFlatLayout({ size, menuIconSize: 200 }).iconSize), [45, 45])
        //色塊框線: 內容寬200、圖示20時, 兩色塊可用寬為200-60-46=94, 框線上限為47, 此時色塊為0
        assert.deepEqual([0, 3, 200].map((v) => calcFlatLayout({ colorBlockBorderWidth: v }).blockBorderWidth), [0, 3, 47])
        assert.equal(calcFlatLayout({ colorBlockBorderWidth: 200 }).blockSize, 0)
        assert.equal(calcFlatLayout({ menuIconSize: 12, colorBlockSize: 5 }).toolHeight, 28) //工具列高至少28
    })

    it('各尺寸之有效、極端、無效值交叉: 各值有限且不小於0, 工具列各項合計不超出內容寬, 總寬高為各列合計', function() {
        let sizes = [null, 'x', 1, 60, 160, 199.5, 224, 500, 1e6]
        let spaces = [null, 0, 5, 12, 12.5, 100]
        let blocks = [null, -1, 0, 5, 22, 200, 1e6]
        let borders = [null, -1, 0, 1, 3, 200]
        let icons = [null, -1, 0, 12, 20, 60, 1e6]
        let n = 0
        for (let size of sizes) {
            for (let space of spaces) {
                for (let colorBlockSize of blocks) {
                    for (let colorBlockBorderWidth of borders) {
                        for (let menuIconSize of icons) {
                            let p = { size, space, colorBlockSize, colorBlockBorderWidth, menuIconSize }
                            let r = calcFlatLayout(p)
                            for (let k of Object.keys(r)) {
                                assert.ok(Number.isFinite(r[k]) && r[k] >= 0, `${k} ${r[k]} ${JSON.stringify(p)}`)
                            }
                            assert.ok(toolItems(r) <= r.contentWidth, `${toolItems(r)} ${JSON.stringify(p)}`)
                            assert.ok(Math.max(r.iconSize + 8, r.blockSize + 2 * r.blockBorderWidth) <= r.toolHeight, JSON.stringify(p))
                            assert.equal(r.width, r.contentWidth + 2 * r.padding + 2)
                            assert.ok(Math.abs(r.height - (r.toolHeight + r.surfaceHeight + 22 * 2 + 28 + 28 * 4 + 28 + 5 * r.space + 2 * r.padding + 2)) < 1e-6)
                            n++
                        }
                    }
                }
            }
        }
        assert.equal(n, 9 * 6 * 7 * 6 * 7)
    })

    it('固定之列高、軌高、球徑與欄寬', function() {
        assert.deepEqual(rows, {
            barHeight: 22, //色相與透明度各22, 軌10、球16
            barTrack: 10,
            barBall: 16,
            modeHeight: 28,
            channelHeight: 28, //通道各28, 軌6、球12、輸入框24; 標籤12、間隔8、輸入框46
            channelTrack: 6,
            channelBall: 12,
            channelLabel: 12,
            channelGap: 8,
            channelInput: 46,
            inputHeight: 24,
            confirmHeight: 28,
            hexInput: 72,
        })
    })

    it('通道列: 標籤、滑桿、輸入框與兩間隔合計等於內容寬', function() {
        for (let size of [160, 200, 224, 500]) {
            let r = calcFlatLayout({ size })
            assert.equal(rows.channelLabel + rows.channelGap + r.sliderWidth + rows.channelGap + rows.channelInput, size)
            assert.equal(r.sliderWidth, size - 74)
        }
    })

})
