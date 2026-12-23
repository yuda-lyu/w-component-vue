<template>
    <div class="bkh">


        <div class="head1"><span style="cursor:pointer;" title="open for copy link to view component" onclick="window.open('//yuda-lyu.github.io/w-component-vue/examples/app.html?cmp='+this.innerText,'_blank')">w-panel-divide-multi</span></div>


        <div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'default'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:300px;"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'rows & cols'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="3"
                        :cols="3"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'layouts'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="2"
                        :layouts="['1:1', '2:2', '3:3']"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'ratiosX & ratiosY'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="3"
                        :ratiosX.sync="WPanelDivideMulti.ratiosX"
                        :ratiosY.sync="WPanelDivideMulti.ratiosY"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

                <div style="padding:5px 0px; font-size:0.7rem;">ratiosX: {{WPanelDivideMulti.ratiosX}}</div>
                <div style="padding:0px 0px 5px 0px; font-size:0.7rem;">ratiosY: {{WPanelDivideMulti.ratiosY}}</div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'sectionWidthMin & sectionHeightMin'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="3"
                        :sectionWidthMin="150"
                        :sectionHeightMin="100"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'sectionWidthMax & sectionHeightMax'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="3"
                        :sectionWidthMax="400"
                        :sectionHeightMax="300"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'barColor'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="2"
                        :barColor="'#f26'"
                    >
                        <template v-slot:pane="props">
                            <div :style="`width:${props.width}px; height:${props.height}px; overflow:auto;`">
                                <div style="padding:0px 5px; font-size:0.6rem; background:#eef; user-select:none; user-drag:none;">[{{props.row}},{{props.col}}]({{props.width}}px, {{props.height}}px)</div>
                                <div v-html="WPanelDivideMulti.htmls[props.index]"></div>
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'barSize'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="2"
                        :barSize="1"
                        :ratiosX.sync="WPanelDivideMulti.ratiosXA"
                        :ratiosY.sync="WPanelDivideMulti.ratiosYA"
                    >
                        <template v-slot:pane="props">
                            <div :style="`position:relative; width:${props.width}px; height:${props.height}px; overflow:hidden;`">
                                <img
                                    :style="`position:absolute; top:${props.row === 0 ? 0 : -WPanelDivideMulti.ratiosYA[props.col][0]*400}px; left:${props.col === 0 ? 0 : -WPanelDivideMulti.ratiosXA[0]*800}px; width:800px; height:600px; user-select:none; user-drag:none;`"
                                    :src="(props.row+props.col)%2 === 0 ? 'https://cdn.jsdelivr.net/npm/w-demores/res/img/view/001.jpg' : 'https://cdn.jsdelivr.net/npm/w-demores/res/img/view/001-gray.jpg'"
                                />
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'barBorderSize & barBorderColor'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="2"
                        :barBorderSize="10"
                        :barBorderColor="'rgba(255,255,255,0.25)'"
                        :ratiosX.sync="WPanelDivideMulti.ratiosXB"
                        :ratiosY.sync="WPanelDivideMulti.ratiosYB"
                    >
                        <template v-slot:pane="props">
                            <div :style="`position:relative; width:${props.width}px; height:${props.height}px; overflow:hidden;`">
                                <img
                                    :style="`position:absolute; top:${props.row === 0 ? 0 : -WPanelDivideMulti.ratiosYB[props.col][0]*400}px; left:${props.col === 0 ? 0 : -WPanelDivideMulti.ratiosXB[0]*800}px; width:800px; height:600px; user-select:none; user-drag:none;`"
                                    :src="(props.row+props.col)%2 === 0 ? 'https://cdn.jsdelivr.net/npm/w-demores/res/img/view/001.jpg' : 'https://cdn.jsdelivr.net/npm/w-demores/res/img/view/001-gray.jpg'"
                                />
                            </div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'draggable'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="2"
                        :cols="2"
                        :draggable="false"
                    >
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'dragRowMode'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="3"
                        :cols="3"
                        :dragRowMode="'all-cols'"
                        :barColorHover="'#64b5f6'"
                    >
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'scrollable'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows="6"
                        :cols="9"
                        :scrollable="true"
                        :sectionWidthMin="110"
                        :sectionHeightMin="80"
                    >
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'showToolbar'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows.sync="WPanelDivideMulti.lyA.rows"
                        :cols.sync="WPanelDivideMulti.lyA.cols"
                        :showToolbar="true"
                    >
                        <template v-slot:toolbar-left>
                            <span style="font-size:0.8rem;">Layout</span>
                        </template>
                        <template v-slot:toolbar-right="props">
                            <button @click="props.setLayout(4, 5)">4 x 5</button>
                            <span style="margin-left:auto; font-size:0.8rem;">{{props.rows}} x {{props.cols}}</span>
                        </template>
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'showToolbar & layouts with text'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows.sync="WPanelDivideMulti.lyB.rows"
                        :cols.sync="WPanelDivideMulti.lyB.cols"
                        :showToolbar="true"
                        :layouts="WPanelDivideMulti.layoutsText"
                    >
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


            <div class="bk" style="display:block;">
                <demolink
                    :kbname="'w-panel-divide-multi'"
                    :casename="'showToolbar & selectProps'"
                ></demolink>

                <div style="display:inline-block; border:1px solid #ddd;">
                    <w-panel-divide-multi
                        style="width:800px; height:400px;"
                        :rows.sync="WPanelDivideMulti.lyC.rows"
                        :cols.sync="WPanelDivideMulti.lyC.cols"
                        :showToolbar="true"
                        :toolbarHeight="30"
                        :toolbarPaddingStyle="{v:0,h:10}"
                        :toolbarBackgroundColor="'#3c4047'"
                        :toolbarBorderColor="'#4a4f57'"
                        :paneBackgroundColor="'#0b1220'"
                        :barColor="'#fff'"
                        :barColorHover="'#ff4081'"
                        :selectProps="WPanelDivideMulti.selectPropsDark"
                    >
                        <template v-slot:pane="props">
                            <div style="padding:5px 8px; font-size:0.7rem; color:#fff;">[{{props.row}},{{props.col}}] {{Math.round(props.width)}} x {{Math.round(props.height)}}</div>
                        </template>
                    </w-panel-divide-multi>
                </div>

            </div>


        </div>


    </div>
</template>

<script>
import demolink from './components/demolink.vue'
import WPanelDivideMulti from './components/WPanelDivideMulti.vue'


export default {
    components: {
        demolink,
        WPanelDivideMulti,
    },
    props: {
    },
    data: function() {
        let h = '<div style="margin:20px;">1. Lorem ipsum dolor sit, amet consectetur adipisicing elit. Quis praesentium cumque magnam odio iure quidem, quod illum numquam possimus obcaecati commodi minima assumenda consectetur culpa fuga nulla ullam. In, libero. </div><div style="margin:20px;">2. Lorem ipsum dolor sit, amet consectetur adipisicing elit. Quis praesentium cumque magnam odio iure quidem, quod illum numquam possimus obcaecati commodi minima assumenda consectetur culpa fuga nulla ullam. In, libero. </div>'
        let htmls = []
        for (let k = 0; k < 9; k++) {
            htmls.push('<h2 style="margin:20px;">Pane ' + k + '</h2>' + h)
        }
        return {
            'WPanelDivideMulti': {
                htmls,
                'ratiosX': [0.25, 0.5],
                'ratiosY': [[0.5], [0.5], [0.5]],
                'ratiosXA': [0.5],
                'ratiosYA': [[0.5], [0.5]],
                'ratiosXB': [0.5],
                'ratiosYB': [[0.5], [0.5]],
                'lyA': { rows: 2, cols: 2 },
                'lyB': { rows: 1, cols: 2 },
                'lyC': { rows: 2, cols: 2 },
                'layoutsText': [
                    { rows: 1, cols: 1, text: 'Single' },
                    { rows: 1, cols: 2, text: 'Side by side' },
                    { rows: 2, cols: 2, text: 'Four' },
                ],
                'selectPropsDark': {
                    textFontSize: '0.72rem',
                    textColor: '#fff',
                    borderRadius: 5,
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    backgroundColorHover: 'rgba(255,255,255,0.14)',
                    backgroundColorFocus: 'rgba(255,255,255,0.14)',
                    borderColor: 'rgba(255,255,255,0.25)',
                    borderColorHover: 'rgba(255,255,255,0.45)',
                    borderColorFocus: 'rgba(255,255,255,0.45)',
                    expansionIconColor: '#aab4bd',
                    itemTextFontSize: '0.72rem',
                    itemTextColor: '#fff',
                    itemTextColorHover: '#fff',
                    itemTextColorActive: '#fff',
                    itemBackgroundColor: '#141a23',
                    itemBackgroundColorHover: '#232b36',
                    itemBackgroundColorActive: '#5a1d3c',
                    defItemHeight: 24,
                },
            },
        }
    },
}
</script>

<style scoped>
</style>
