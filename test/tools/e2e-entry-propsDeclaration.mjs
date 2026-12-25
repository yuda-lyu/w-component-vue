import WColorSelect from '@src/components/WColorSelect.vue'
import WTooltip from '@src/components/WTooltip.vue'
import WPopup from '@src/components/WPopup.vue'
import WPanelScrolly from '@src/components/WPanelScrolly.vue'
import WPanelScrollyCore from '@src/components/WPanelScrollyCore.vue'
import WText from '@src/components/WText.vue'
import WTextCore from '@src/components/WTextCore.vue'


//e2e-entry-propsDeclaration: 供unit-propsDeclaration.test.mjs打包, 取各元件所宣告之props(@src為待測之src資料夾)
//  window.declOf(comp): { prop名: [型別名, 宣告預設] }, 預設為函數(物件型)者取其回傳值, 未宣告者各為'none'


let comps = { WColorSelect, WTooltip, WPopup, WPanelScrolly, WPanelScrollyCore, WText, WTextCore }


window.declOf = (comp) => {
    let r = {}
    let ps = comps[comp].props
    Object.keys(ps).forEach((k) => {
        let p = ps[k]
        let type = p.type ? p.type.name : 'none'
        let def = 'default' in p ? p.default : 'none'
        if (typeof def === 'function') {
            def = def()
        }
        r[k] = [type, def]
    })
    return r
}
