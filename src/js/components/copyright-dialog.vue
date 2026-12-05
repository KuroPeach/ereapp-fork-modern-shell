<script setup>
import { toRefs } from 'vue';

import { getGameVersion } from '@/js/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  appVersion: String,
  gameBase: Object,
  visible: Boolean,
});
const { appVersion, gameBase, visible } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['copyright-close']);
</script>

<template>
  <el-dialog
    :model-value="visible"
    width="80%"
    @close="emit('copyright-close')"
  >
    <template #header>
      <div style="text-align: center; font-weight: bold">
        版权信息 <small>Copyright</small>
      </div>
    </template>
    <el-descriptions :column="2" size="large" border>
      <template #title>游戏基本信息 <small>Game Information</small></template>
      <template v-if="gameBase.author">
        <el-descriptions-item>
          <template #label>游戏名称 <small>Title</small></template>
          {{ gameBase.title }} @ {{ gameBase.gameCode }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>游戏发布时间 <small>Release Year</small></template>
          {{ gameBase['year'] }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>版本 <small>Version</small></template>
          {{ gameBase.versionName ?? getGameVersion(gameBase.version) }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>最低支持版本 <small>Min. Version</small></template>
          {{ getGameVersion(gameBase['allowVersion']) }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>作者 <small>Author</small></template>
          <template
            v-for="(author, i) in gameBase.author.split('|')"
            :key="`author-${i}`"
            ><el-divider v-if="i > 0" direction="vertical" />{{
              author.replace(/^\s+|\s+$/, '')
            }}</template
          >
        </el-descriptions-item>
        <el-descriptions-item
          v-if="
            typeof gameBase['site'] === 'string' &&
            gameBase['site'].startsWith('http')
          "
        >
          <template #label>发布页 <small>Release Page</small></template>
          <el-link :href="gameBase['site']" target="_blank" type="warning">
            点击跳转 / Click Here
          </el-link>
        </el-descriptions-item>
        <el-descriptions-item :span="2">
          <template #label>追加信息 <small>Additional Info</small></template>
          {{ gameBase.info }}
        </el-descriptions-item>
      </template>
      <template v-else>
        <el-descriptions-item>
          <template #label>未知 <small>Unknown</small></template>
          未加载游戏，还什么都不知道哦 <small>No game loaded yet.</small>
        </el-descriptions-item>
      </template>
    </el-descriptions>
    <br />
    <el-descriptions size="large" border :column="2">
      <template #title>引擎信息 <small>Engine Information</small></template>
      <el-descriptions-item>
        <template #label>名称 <small>Name</small></template>
        ere.app
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label>版本 <small>Version</small></template>
        {{ appVersion }}
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label>发布时间 <small>Released</small></template>
        2024 ～
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label>开发 <small>Developer</small></template>
        黑奴队长
        <el-divider direction="vertical" />
        星尘之路
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label
          >例程 &amp; 测试 <small>Examples &amp; Testing</small></template
        >
        无名路人<el-divider direction="vertical" />黑奴队长
      </el-descriptions-item>
      <el-descriptions-item>
        <template #label>发布页 <small>Release Page</small></template>
        <el-link
          href="https://github.com/KuroPeach/ereapp-fork-modern-shell/releases/latest"
          target="_blank"
          type="warning"
        >
          点击跳转 / Click Here
        </el-link>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
