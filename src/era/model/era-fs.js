import { Capacitor, registerPlugin } from '@capacitor/core';

const Saf = registerPlugin('Saf');

/** @type {{ treeUri: string | null }} */
const currentRoot = {
  treeUri: null,
};

function normalizePath(relPath) {
  if (relPath === undefined || relPath === null) {
    return '';
  }
  return String(relPath)
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .replace(/^\.\//, '');
}

function requireTreeUri() {
  if (!currentRoot.treeUri) {
    throw new Error('游戏根目录尚未设置');
  }
  return currentRoot.treeUri;
}

/**
 * 记录当前游戏根目录。
 * @param {{ treeUri: string }} root
 */
function setRoot({ treeUri } = {}) {
  if (!treeUri) {
    throw new Error('treeUri 不能为空');
  }
  currentRoot.treeUri = treeUri;
  return { treeUri: currentRoot.treeUri };
}

function getRoot() {
  return { treeUri: currentRoot.treeUri };
}

function isReady() {
  return Boolean(currentRoot.treeUri);
}

async function childUri(relPath) {
  const { uri } = await Saf.childUri({
    treeUri: requireTreeUri(),
    path: normalizePath(relPath),
  });
  return uri;
}

/**
 * 读取 SAF 根目录下的文本文件（UTF-8）。
 * @param {string} relPath
 */
async function readText(relPath) {
  const { data } = await Saf.readText({
    treeUri: requireTreeUri(),
    path: normalizePath(relPath),
  });
  return data;
}

async function exists(relPath) {
  if (!currentRoot.treeUri) {
    return false;
  }
  const { value } = await Saf.exists({
    treeUri: currentRoot.treeUri,
    path: normalizePath(relPath),
  });
  return Boolean(value);
}

/**
 * 把 SAF 文件映射为 WebView 可加载的 URL。
 * @param {string} relPath
 */
async function url(relPath) {
  return Capacitor.convertFileSrc(await childUri(relPath));
}

/**
 * 批量把 SAF 相对路径转成 WebView 可加载的 URL。
 * 只做 URI 构造，不访问文件内容，适合启动时一次性处理大量资源。
 * @param {string[]} relPaths
 */
async function urls(relPaths) {
  if (!Array.isArray(relPaths) || relPaths.length === 0) {
    return [];
  }
  const { uris } = await Saf.childUris({
    treeUri: requireTreeUri(),
    paths: relPaths.map(normalizePath),
  });
  return (uris || []).map((uri) => Capacitor.convertFileSrc(uri));
}

/**
 * 递归扫描 SAF 目录，返回目录下所有文件的相对路径。
 * @param {string} relPath
 */
async function scanFiles(relPath) {
  const { files } = await Saf.scanFiles({
    treeUri: requireTreeUri(),
    path: normalizePath(relPath),
  });
  return Array.isArray(files) ? files : [];
}

/**
 * 通过 script 标签加载 SAF 里的脚本，避免把整个 bundle 作为字符串跨桥传入 JS。
 * WebView 会用 _capacitor_content_ 通道流式读取文件。
 * @param {string} relPath
 */
async function loadScript(relPath) {
  const src = await url(relPath);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.charset = 'utf-8';
    script.async = false;
    script.onload = () => {
      script.remove();
      resolve();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('脚本加载失败: ' + relPath));
    };
    document.head.appendChild(script);
  });
}

/**
 * 原地写入 SAF 根目录下的文本文件（UTF-8），父目录不存在时自动创建。
 * 覆盖已有文件前会临时备份为 <path>.bak；写入成功或恢复成功后删除，
 * 仅恢复失败时保留备份。
 * @param {string} relPath
 * @param {string} data
 */
async function writeText(relPath, data) {
  const path = normalizePath(relPath);
  if (!path) {
    throw new Error('path 不能为空');
  }
  await Saf.writeText({
    treeUri: requireTreeUri(),
    path,
    data: String(data),
  });
}

async function mkdirs(relPath) {
  const path = normalizePath(relPath);
  if (!path) {
    return;
  }
  await Saf.mkdirs({ treeUri: requireTreeUri(), path });
}

async function remove(relPath) {
  const path = normalizePath(relPath);
  if (!path) {
    throw new Error('path 不能为空');
  }
  const { value } = await Saf.remove({
    treeUri: requireTreeUri(),
    path,
  });
  return Boolean(value);
}

const eraFs = {
  Saf,
  setRoot,
  getRoot,
  isReady,
  childUri,
  readText,
  exists,
  url,
  urls,
  scanFiles,
  loadScript,
  writeText,
  mkdirs,
  remove,
};

export { normalizePath, Saf };
export default eraFs;
