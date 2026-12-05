import 'core-js/actual';
import 'element-plus/dist/index.css';
import 'element-plus/theme-chalk/dark/css-vars.css';
import '@/assets/fonts/font.css';

import { HomeFilled } from '@element-plus/icons-vue';
import ElementPlus from 'element-plus';
import { createApp } from 'vue';

import App from '@/js/app.vue';

const app = createApp(App);
app.component(HomeFilled.name, HomeFilled);
app.use(ElementPlus).mount('#app');

const css = `html {
    background-color: var(--el-bg-color);
    border-block-color: white;
    border-inline-color: white;
    border-color: white;
    caret-color: white;
    color: white;
    column-rule-color: white;
    fill: black;
    flood-color: black;
    lighting-color: white;
    outline-color: white;
    stop-color: black;
    text-decoration-color: white;
    text-emphasis-color: white;
}
    
`;
if (
  !window.getComputedStyle ||
  !window.getComputedStyle(document.querySelector('body'))['color-scheme']
) {
  var style = document.createElement('style');
  style.innerHTML = css;
  document.querySelector('body').append(style);

  var svg = document.querySelector('svg');
  svg.parentElement.style.fill = '#9e9eff';
  svg.style.fill = '#9e9eff';
  svg.querySelector('path').style.fill = '#9e9eff';
}
