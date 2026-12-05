<script setup>
import { toRefs } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  contents: Array,
  isList: Boolean,
  keyPrefix: String,
});

const { contents, isList } = toRefs(props);

/*** @param {{color:string,title:string,display:string,fontSize:string,fontStyle:string,fontWeight:string,opacity:number,textAlignLast,textShadow}} span */
function getTextStyle(span) {
  return {
    color: span.color,
    cursor: span.title ? 'help' : '',
    display: span.display,
    fontSize: span.fontSize,
    fontStyle: span.fontStyle,
    fontWeight: span.fontWeight,
    lineHeight: 1.5,
    opacity: span.opacity || 1,
    textAlignLast: span.textAlignLast,
    textDecoration: span.title ? 'underline dotted' : '',
    textShadow: span.textShadow,
  };
}
</script>

<template>
  <template v-if="isList">
    <template v-for="(span, i) in contents" :key="`${keyPrefix}-${i}`">
      <template v-if="span['isBlank'] > 0"
        ><span
          ><template
            v-for="(_, j) in new Array(Math.floor(+span['isBlank'])).fill(
              void 0,
            )"
            v-bind:key="`blank-${i}-${j}`"
            >&nbsp;</template
          ></span
        ></template
      >
      <template v-else-if="span['isBr'] > 0"
        ><br
          v-for="(_, j) in new Array(Math.floor(+span['isBr'])).fill(void 0)"
          v-bind:key="`br-${i}-${j}`"
      /></template>
      <el-divider
        v-else-if="!!span['isDivider']"
        :border-style="span.content ? 'dashed' : 'solid'"
        :direction="span.content ? 'horizontal' : 'vertical'"
        content-position="left"
        >{{ span.content }}</el-divider
      >
      <template
        v-else-if="
          typeof span['url'] === 'string' && span['url'].startsWith('http')
        "
      >
        <el-tooltip :enterable="false" :hide-after="0">
          <template #content>
            <span class="era-tooltip">{{ span['url'] }}</span>
          </template>
          <el-link
            :href="span['url']"
            :style="getTextStyle(span)"
            target="_blank"
            type="warning"
            >{{ span.content }}</el-link
          >
        </el-tooltip>
      </template>
      <el-tooltip
        v-else-if="span.title !== undefined"
        :enterable="false"
        :hide-after="0"
        popper-class="era-tooltip"
      >
        <template #content>
          <template
            v-for="(tLine, j) in span.title.split('\n')"
            :key="`${keyPrefix}-${i}-${j}`"
            ><br v-if="j > 0" />{{ tLine }}</template
          >
        </template>
        <span :style="getTextStyle(span)">{{ span.content }}</span>
      </el-tooltip>
      <span v-else :style="getTextStyle(span)">{{ span.content }}</span>
    </template>
  </template>
  <template v-else>
    <template v-for="(content, i) in contents" :key="`${keyPrefix}-${i}`"
      ><br v-if="i" /><span style="line-height: 1.5">{{
        content
      }}</span></template
    >
  </template>
</template>
