import Vue from 'vue'
import WDialog from '@src/components/WDialog.vue'


//e2e-entry-dialogPressInside: e2e-dialogPressInside.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載已開啟之WDialog
//  cfg.isModal: 傳給WDialog; hasCloseBtn固定為false(有關閉鈕時非強制模式點外側不關閉)
//  內容: 可選取之文字(#plain)、攔截pointerdown與mousedown傳遞之區塊(#stop)、對pointerdown呼叫preventDefault之區塊(#prevent, 瀏覽器因而不發出其後之相容mousedown)
//  window.vm: 根實例, vm.show為彈窗之顯示狀態


window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WDialog },
        data: { cfg, show: true },
        template: `
            <div id="host">
                <WDialog :show.sync="show" :isModal="cfg.isModal === true" :hasCloseBtn="false">
                    <template v-slot:content>
                        <div style="padding:30px; height:200px;">
                            <p id="plain">Select this sentence by dragging</p>
                            <div id="stop" style="padding:8px 0;" @pointerdown.stop @mousedown.stop>Zone that stops propagation</div>
                            <div id="prevent" style="padding:8px 0;" @pointerdown.prevent>Zone that prevents default</div>
                        </div>
                    </template>
                </WDialog>
            </div>
        `,
    }).$mount(el)
}
