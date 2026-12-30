<template>
    <div class="bkh">


        <div class="head1"><span style="cursor:pointer;" title="open for copy link to view component" onclick="window.open('//yuda-lyu.github.io/w-component-vue/examples/app.html?cmp='+this.innerText,'_blank')">w-panel-scrolly</span></div>


        <div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'default'"
                ></demolink>

                <w-panel-scrolly
                    style="width:240px; height:200px;"
                >
                    <table :style="WPanelScrolly.tableStyle"><tbody><tr><td :style="WPanelScrolly.tdStyle">11</td><td :style="WPanelScrolly.tdStyle">12</td><td :style="WPanelScrolly.tdStyle">13</td><td :style="WPanelScrolly.tdStyle">14</td></tr><tr><td :style="WPanelScrolly.tdStyle">21</td><td :style="WPanelScrolly.tdStyle">22</td><td :style="WPanelScrolly.tdStyle">23</td><td :style="WPanelScrolly.tdStyle">24</td></tr><tr><td :style="WPanelScrolly.tdStyle">31</td><td :style="WPanelScrolly.tdStyle">32</td><td :style="WPanelScrolly.tdStyle">33</td><td :style="WPanelScrolly.tdStyle">34</td></tr><tr><td :style="WPanelScrolly.tdStyle">41</td><td :style="WPanelScrolly.tdStyle">42</td><td :style="WPanelScrolly.tdStyle">43</td><td :style="WPanelScrolly.tdStyle">44</td></tr><tr><td :style="WPanelScrolly.tdStyle">51</td><td :style="WPanelScrolly.tdStyle">52</td><td :style="WPanelScrolly.tdStyle">53</td><td :style="WPanelScrolly.tdStyle">54</td></tr></tbody></table>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'events'"
                ></demolink>

                <w-panel-scrolly
                    style="width:240px; height:200px;"
                    @scroll="(msg)=>{getEvents('scroll',msg)}"
                    @scroll-infor="(msg)=>{getEvents('scroll-infor',msg)}"
                    @resize="(msg)=>{getEvents('resize',msg)}"
                    @mutation="(msg)=>{getEvents('mutation',msg)}"
                    @visible="(msg)=>{getEvents('visible',msg)}"
                    @update:scrollTop="(msg)=>{getEvents('update:scrollTop',msg)}"
                >
                    <table :style="WPanelScrolly.tableStyle"><tbody><tr><td :style="WPanelScrolly.tdStyle">11</td><td :style="WPanelScrolly.tdStyle">12</td><td :style="WPanelScrolly.tdStyle">13</td><td :style="WPanelScrolly.tdStyle">14</td></tr><tr><td :style="WPanelScrolly.tdStyle">21</td><td :style="WPanelScrolly.tdStyle">22</td><td :style="WPanelScrolly.tdStyle">23</td><td :style="WPanelScrolly.tdStyle">24</td></tr><tr><td :style="WPanelScrolly.tdStyle">31</td><td :style="WPanelScrolly.tdStyle">32</td><td :style="WPanelScrolly.tdStyle">33</td><td :style="WPanelScrolly.tdStyle">34</td></tr><tr><td :style="WPanelScrolly.tdStyle">41</td><td :style="WPanelScrolly.tdStyle">42</td><td :style="WPanelScrolly.tdStyle">43</td><td :style="WPanelScrolly.tdStyle">44</td></tr><tr><td :style="WPanelScrolly.tdStyle">51</td><td :style="WPanelScrolly.tdStyle">52</td><td :style="WPanelScrolly.tdStyle">53</td><td :style="WPanelScrolly.tdStyle">54</td></tr></tbody></table>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'barOpacity & barOpacityHover'"
                ></demolink>

                <w-panel-scrolly
                    style="width:240px; height:200px;"
                    :barOpacity="0"
                    :barOpacityHover="0.8"
                >
                    <table :style="WPanelScrolly.tableStyle"><tbody><tr><td :style="WPanelScrolly.tdStyle">11</td><td :style="WPanelScrolly.tdStyle">12</td><td :style="WPanelScrolly.tdStyle">13</td><td :style="WPanelScrolly.tdStyle">14</td></tr><tr><td :style="WPanelScrolly.tdStyle">21</td><td :style="WPanelScrolly.tdStyle">22</td><td :style="WPanelScrolly.tdStyle">23</td><td :style="WPanelScrolly.tdStyle">24</td></tr><tr><td :style="WPanelScrolly.tdStyle">31</td><td :style="WPanelScrolly.tdStyle">32</td><td :style="WPanelScrolly.tdStyle">33</td><td :style="WPanelScrolly.tdStyle">34</td></tr><tr><td :style="WPanelScrolly.tdStyle">41</td><td :style="WPanelScrolly.tdStyle">42</td><td :style="WPanelScrolly.tdStyle">43</td><td :style="WPanelScrolly.tdStyle">44</td></tr><tr><td :style="WPanelScrolly.tdStyle">51</td><td :style="WPanelScrolly.tdStyle">52</td><td :style="WPanelScrolly.tdStyle">53</td><td :style="WPanelScrolly.tdStyle">54</td></tr></tbody></table>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'scrollTop'"
                ></demolink>

                <div style="font-size:0.8rem; color:#aaa;">scrollTop: {{WPanelScrolly.scrollTop}}</div>

                <w-panel-scrolly
                    style="width:240px; height:200px;"
                    :scrollTop.sync="WPanelScrolly.scrollTop"
                    @update:scrollTop="updateScrollTop"
                >
                    <table :style="WPanelScrolly.tableStyle"><tbody><tr><td :style="WPanelScrolly.tdStyle">11</td><td :style="WPanelScrolly.tdStyle">12</td><td :style="WPanelScrolly.tdStyle">13</td><td :style="WPanelScrolly.tdStyle">14</td></tr><tr><td :style="WPanelScrolly.tdStyle">21</td><td :style="WPanelScrolly.tdStyle">22</td><td :style="WPanelScrolly.tdStyle">23</td><td :style="WPanelScrolly.tdStyle">24</td></tr><tr><td :style="WPanelScrolly.tdStyle">31</td><td :style="WPanelScrolly.tdStyle">32</td><td :style="WPanelScrolly.tdStyle">33</td><td :style="WPanelScrolly.tdStyle">34</td></tr><tr><td :style="WPanelScrolly.tdStyle">41</td><td :style="WPanelScrolly.tdStyle">42</td><td :style="WPanelScrolly.tdStyle">43</td><td :style="WPanelScrolly.tdStyle">44</td></tr><tr><td :style="WPanelScrolly.tdStyle">51</td><td :style="WPanelScrolly.tdStyle">52</td><td :style="WPanelScrolly.tdStyle">53</td><td :style="WPanelScrolly.tdStyle">54</td></tr></tbody></table>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'direction x & clipPadding'"
                ></demolink>

                <div style="font-size:0.8rem; color:#aaa;">scrollLeft: {{WPanelScrolly.scrollLeft}}</div>

                <w-panel-scrolly
                    style="width:240px;"
                    direction="x"
                    :clipPadding="{top:10, bottom:14}"
                    :scrollLeft.sync="WPanelScrolly.scrollLeft"
                >
                    <div :style="WPanelScrolly.rowStyle"><div :style="WPanelScrolly.cardStyle">card 1</div><div :style="WPanelScrolly.cardStyle">card 2</div><div :style="WPanelScrolly.cardStyle">card 3</div><div :style="WPanelScrolly.cardStyle">card 4</div><div :style="WPanelScrolly.cardStyle">card 5</div><div :style="WPanelScrolly.cardStyle">card 6</div></div>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'direction xy'"
                ></demolink>

                <w-panel-scrolly
                    style="width:240px; height:200px;"
                    direction="xy"
                >
                    <table :style="WPanelScrolly.tableStyle"><tbody><tr><td :style="WPanelScrolly.tdStyle">11</td><td :style="WPanelScrolly.tdStyle">12</td><td :style="WPanelScrolly.tdStyle">13</td><td :style="WPanelScrolly.tdStyle">14</td><td :style="WPanelScrolly.tdStyle">15</td><td :style="WPanelScrolly.tdStyle">16</td></tr><tr><td :style="WPanelScrolly.tdStyle">21</td><td :style="WPanelScrolly.tdStyle">22</td><td :style="WPanelScrolly.tdStyle">23</td><td :style="WPanelScrolly.tdStyle">24</td><td :style="WPanelScrolly.tdStyle">25</td><td :style="WPanelScrolly.tdStyle">26</td></tr><tr><td :style="WPanelScrolly.tdStyle">31</td><td :style="WPanelScrolly.tdStyle">32</td><td :style="WPanelScrolly.tdStyle">33</td><td :style="WPanelScrolly.tdStyle">34</td><td :style="WPanelScrolly.tdStyle">35</td><td :style="WPanelScrolly.tdStyle">36</td></tr><tr><td :style="WPanelScrolly.tdStyle">41</td><td :style="WPanelScrolly.tdStyle">42</td><td :style="WPanelScrolly.tdStyle">43</td><td :style="WPanelScrolly.tdStyle">44</td><td :style="WPanelScrolly.tdStyle">45</td><td :style="WPanelScrolly.tdStyle">46</td></tr><tr><td :style="WPanelScrolly.tdStyle">51</td><td :style="WPanelScrolly.tdStyle">52</td><td :style="WPanelScrolly.tdStyle">53</td><td :style="WPanelScrolly.tdStyle">54</td><td :style="WPanelScrolly.tdStyle">55</td><td :style="WPanelScrolly.tdStyle">56</td></tr></tbody></table>
                </w-panel-scrolly>

            </div>


            <div class="bk">
                <demolink
                    :kbname="'w-panel-scrolly'"
                    :casename="'barColor & barColorHover'"
                ></demolink>

                <w-panel-scrolly
                    style="width:240px; height:200px; background:#26272a;"
                    :barColor="'rgba(255,255,255,0.6)'"
                    :barColorHover="'rgba(255,255,255,0.9)'"
                >
                    <div style="padding:10px 16px; color:#ececee; font-size:0.8rem;">
                        <div style="padding:10px 0px;" :key="k" v-for="k in 12">item {{k}}</div>
                    </div>
                </w-panel-scrolly>

            </div>


        </div>


    </div>
</template>

<script>
import demolink from './components/demolink.vue'
import WPanelScrolly from './components/WPanelScrolly.vue'


export default {
    components: {
        demolink,
        WPanelScrolly,
    },
    props: {
    },
    data: function() {
        return {
            'WPanelScrolly': {
                'tableStyle': 'border-collapse:collapse; background-image:linear-gradient(141deg, #4cc5f8 0%, #3fd8eb 75%);',
                'tdStyle': 'padding:50px 22px; color:white; border:1px solid rgba(255,255,255,0.5); font-size:0.8rem;',
                'scrollTop': 100,
                'scrollLeft': 0,
                'rowStyle': 'white-space:nowrap; font-size:0;',
                'cardStyle': 'display:inline-block; vertical-align:top; margin:0 8px; padding:14px 18px; border-radius:20px; font-size:0.8rem; background:#fff; color:#555; box-shadow:0 12px 20px -10px rgba(255,152,0,0.55), 0 4px 20px 0 rgba(0,0,0,0.12), 0 7px 8px -5px rgba(255,152,0,0.2);',
            },
        }
    },
    methods: {
        getEvents: function(evName, msg) {
            console.log('getEvents', evName, msg)
        },
        updateScrollTop: function(msg) {
            console.log('updateScrollTop', msg)
        },
    },
}
</script>

<style scoped>
</style>
