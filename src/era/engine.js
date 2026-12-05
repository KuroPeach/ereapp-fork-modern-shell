import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import semver from 'semver';

import { loggerLevelEnum, QuitException } from '@/era/const';
import EraApi from '@/era/model/era-api';
import eraFs, { normalizePath, Saf } from '@/era/model/era-fs';
import windowPlugin from '@/era/window-plugin';
import connector from '@/js/utils/connector';
import {
  fuckOffUtf8Bom,
  getEmptyConfigForm,
  getGameVersion,
  safelyGetObjectEntry,
  simplifiedFullStack,
} from '@/js/utils/value-utils';

const lastPathKey = 'lastPath';
const forcePickKey = 'forcePick';
let engineVersion = '2.2.0';
const desktopVersion = '5.2.0';

const apiNames = [];

class Era {
  /** @type {EraConfig} */
  config = {};
  /** @type {EraData} */
  data = {};
  /** @type {Record<string,1|2>} */
  extendedTables = {};
  fieldNames = {};
  /** @type {EraConfig} */
  fixedConfig = {};
  /** @type {EraGlobal} */
  global = {};
  /** @type {EraStatic} */
  staticData = {};
  /** @type {Record<string,EraResource>} */
  res = {};
  path = '';

  constructor() {
    this.api = new EraApi(this);
    apiNames.push(
      ...Object.getOwnPropertyNames(Object.getPrototypeOf(this.api))
        .filter((f) => f !== 'constructor')
        .sort(),
    );
  }

  error(message, stack) {
    stack = simplifiedFullStack(stack);
    connector.connect('error', { message, stack });
  }

  log(info, stack, level = loggerLevelEnum.info) {
    connector.connect('log', { level, message: info, stack });
  }

  syncConfig() {
    connector.connect('setConfig', {
      config: this.config,
      fixed: this.fixedConfig,
    });
  }

  async saveConfig() {
    if (this.config.window.orientation === void 0) {
      this.config.window.orientation = 1;
    }
    await windowPlugin.setOrientation({
      value: this.config.window.orientation.toString(),
    });
    return await eraFs.writeText(
      'ere.config.json',
      JSON.stringify(this.config, null, 2),
    );
  }

  async start() {
    engineVersion = (await App.getInfo()).version;
    // restore last path
    const lastPath = await Preferences.get({ key: lastPathKey });
    const forcePick =
      (await Preferences.get({ key: forcePickKey })).value === '1';
    if (!forcePick) {
      const candidates = [];
      try {
        const { treeUri } = await Saf.restorePermission();
        if (treeUri) {
          candidates.push(treeUri);
        }
      } catch (e) {
        this.api.print('恢复目录授权失败 ... ' + e.stack, {
          flush: true,
          isParagraph: true,
        });
      }
      if (
        lastPath.value &&
        lastPath.value.startsWith('content://') &&
        !candidates.includes(lastPath.value)
      ) {
        candidates.unshift(lastPath.value);
      }
      for (const treeUri of candidates) {
        try {
          await eraFs.setRoot({ treeUri });
          await eraFs.readText('static.json');
          this.path = treeUri;
          break;
        } catch (_) {
          // try next persisted directory
        }
      }
    }
    let showInfo = true;
    do {
      try {
        if (!this.path) {
          this.api.printButton('选择游戏文件夹', 1, {
            align: 'center',
            buttonType: 'primary',
            fontSize: '18px',
            isButton: true,
            showAcc: false,
          });
          await this.api.input({ hideInput: true });
          let picked;
          try {
            picked = await Saf.pickDirectory();
          } catch (e) {
            await this.api.printAndWait('未选择游戏目录，点击屏幕重试 ...', {
              isParagraph: true,
            });
            continue;
          }
          try {
            await eraFs.setRoot({ treeUri: picked.treeUri });
            await eraFs.readText('static.json');
            this.path = picked.treeUri;
          } catch (e) {
            await this.api.printAndWait('这个目录里没有游戏 ... ' + e.message, {
              isParagraph: true,
            });
            continue;
          }
          this.api.println();
        }

        delete self.static;
        delete self['_era'];
        delete self.game;
        delete this.game;

        let current = new Date().getTime();

        // load config
        let config;
        try {
          config = JSON.parse(
            fuckOffUtf8Bom(await eraFs.readText('ere.config.json')),
          );
        } catch (_) {
          // empty
        }

        try {
          // load static data
          const tmp = JSON.parse(
            fuckOffUtf8Bom(await eraFs.readText('static.json')),
          );
          this.staticData = tmp.static;
          this.fieldNames = tmp.names;
          this.res = tmp.res || {};
          this.extendedTables = tmp.extend;
          this.config = config || tmp.config || getEmptyConfigForm();
          this.fixedConfig = tmp.fixed || {};
        } catch (e) {
          this.path = void 0;
          await this.api.printAndWait(
            '加载静态数据 static.json 失败 ... ' + e.stack,
            { isParagraph: true },
          );
          await Preferences.set({
            key: lastPathKey,
            value: void 0,
          });
          continue;
        }

        (this.fixedConfig.system ||= {}).saveCompressedData = false;

        // apply fixed configurations and write back
        Object.entries(this.fixedConfig).forEach(
          /** @param {[string, any]} kv */
          (kv) => {
            if (kv[1] instanceof Object) {
              Object.entries(kv[1]).forEach((kv1) => {
                (this.config[kv[0]] ||= {})[kv1[0]] = kv1[1];
              });
            } else {
              this.config[kv[0]] = kv[1];
            }
          },
        );
        await this.saveConfig();

        connector.connect('setGameBase', this.staticData.gamebase);
        this.syncConfig();
        connector.connect('_version', engineVersion);

        await this.api.clear();
        if (
          this.config.system?._replace &&
          this.staticData._replace?.briefInformationOnLoading
        ) {
          showInfo = false;
          this.api.print(
            [
              this.staticData._replace.briefInformationOnLoading,
              this.staticData._replace.briefInformationAfterLoading
                ? ''
                : '...',
            ],
            {
              flush: true,
            },
          );
        } else {
          this.api.print(
            `静态数据加载完成: ${-(current - (current = new Date().getTime()))}ms .`,
            { flush: true },
          );
        }

        const onResourcesInfo = (
            this.staticData._replace?.briefInformationOnResources ?? ''
          )
            .split('|')
            .filter((e) => e),
          reportTimes = showInfo ? 100 : onResourcesInfo.length;

        if (this.config.system?.resource) {
          const resCount = Object.keys(this.res || {}).length,
            delta = reportTimes > 0 ? Math.floor(resCount / reportTimes) : 0;
          let handled = 0,
            count = 0;
          const resourceFlag = resCount > 0;
          if (resourceFlag) {
            const resKeys = Object.keys(this.res || {});
            const resPaths = new Map();
            const scanRoots = new Set();
            const rootlessKeys = [];
            for (const resKey of resKeys) {
              const res = this.res[resKey];
              if (
                !res ||
                typeof res.path !== 'string' ||
                res.path.startsWith('http')
              ) {
                continue;
              }
              const relPath = normalizePath(res.path);
              if (!relPath || relPath.includes('..')) {
                continue;
              }
              resPaths.set(resKey, relPath);
              const slash = relPath.indexOf('/');
              if (slash > 0) {
                scanRoots.add(relPath.substring(0, slash));
              } else if (slash < 0) {
                rootlessKeys.push(resKey);
              }
            }

            // 一次性递归扫描资源根目录，替代逐文件 exists。
            let existing = null;
            if (scanRoots.size > 0) {
              existing = new Set();
              let scanned = false;
              for (const root of scanRoots) {
                try {
                  const files = await eraFs.scanFiles(root);
                  for (const file of files) {
                    existing.add(normalizePath(file));
                  }
                  scanned = true;
                } catch (_) {
                  // 根目录不存在/不可读时，该目录下的资源按缺失处理
                }
              }
              if (!scanned) {
                existing = null;
              }
            }

            const targets = [];
            if (existing) {
              for (const [resKey, relPath] of resPaths) {
                if (existing.has(relPath)) {
                  targets.push(resKey);
                }
              }
              for (const resKey of rootlessKeys) {
                try {
                  if (await eraFs.exists(resPaths.get(resKey))) {
                    targets.push(resKey);
                  }
                } catch (_) {
                  // empty
                }
              }
            } else {
              // 扫描不可用时退回逐文件检查
              const keys = Array.from(resPaths.keys());
              for (let i = 0; i < keys.length; i += 100) {
                const batch = keys.slice(i, i + 100);
                await Promise.all(
                  batch.map(async (resKey) => {
                    try {
                      if (await eraFs.exists(resPaths.get(resKey))) {
                        targets.push(resKey);
                      }
                    } catch (_) {
                      // empty
                    }
                  }),
                );
              }
            }

            // 批量生成 content URI，避免每个资源一次桥接调用。
            for (let i = 0; i < targets.length; i += 500) {
              const batch = targets.slice(i, i + 500);
              try {
                const urls = await eraFs.urls(
                  batch.map((resKey) => resPaths.get(resKey)),
                );
                if (urls.length === batch.length) {
                  batch.forEach((resKey, index) => {
                    this.res[resKey].path = urls[index];
                    handled++;
                  });
                }
              } catch (_) {
                // empty
              }
            }

            for (let i = 0; i < resKeys.length; i++) {
              count++;
              if (delta > 0 && count % delta === 0) {
                if (showInfo) {
                  this.api.print(`\n加载资源: ${count}/${resCount} ...`, {
                    flush: true,
                  });
                } else {
                  this.api.print([{ isBr: true }, onResourcesInfo.shift()], {
                    flush: true,
                  });
                }
              }
            }
            showInfo &&
              this.api.print(
                `\n${handled} 项资源加载完成: ${-(current - (current = new Date().getTime()))}ms .`,
                { flush: true },
              );
          }
        }

        // load sdk
        await eraFs.loadScript('era.bundle.js');

        // inject apis
        const sdkVersion = safelyGetObjectEntry(self['_era'], 'version.sdk');
        if (
          !sdkVersion ||
          !semver.satisfies(desktopVersion, `>=${sdkVersion}`)
        ) {
          connector.connect('_version', true);
          await this.api.printAndWait(
            `游戏引擎版本过低! 请下载新版本引擎! 游戏SDK版本: ${sdkVersion}, 当前引擎等效版本: ${desktopVersion}`,
            { isParagraph: true },
          );
          this.path = void 0;
          await Preferences.set({
            key: lastPathKey,
            value: void 0,
          });
          continue;
        }
        apiNames.forEach((f) => {
          self['_era'][f] = this.api[f].bind(this.api);
          self['_era'][f]._s = true;
        });
        self['_era'].logger.debug = this.api.logger.debug.bind(this.api);
        self['_era'].logger.assert = this.api.logger.assert.bind(this.api);
        self['_era'].logger.info = this.api.logger.info.bind(this.api);
        self['_era'].logger.warn = this.api.logger.warn.bind(this.api);
        self['_era'].logger.error = this.api.logger.error.bind(this.api);
        self['_era'].raw = this.api.raw.bind(this.api);
        self['_era'].version.engine = desktopVersion;

        self['_era'].proxyKojo = (kojo) => {
          return new Proxy(kojo, {
            get(t, p) {
              if (p in t) {
                const r = (d = {}) =>
                  t[p](
                    typeof d === 'object'
                      ? Object.entries(d)
                          .filter((e) => typeof e[1] === 'string')
                          .map(([k, v]) => [
                            new RegExp(`%${k}%`, 'g'),
                            (v ?? 'void 0').toString(),
                          ])
                      : [],
                    d,
                  );
                Object.entries(t[p]).forEach(([k, v]) => (r[k] = v));
                return r;
              }
              return async () => self['_era'].logger.error('invalid key! ' + p);
            },
            set() {
              self['_era'].logger.warn('cannot set properties in .kojo!');
            },
            deleteProperty() {
              self['_era'].logger.warn('cannot delete properties in .kojo!');
            },
          });
        };
        self['_era'].proxyKojo._s = true;

        self['_era'].dispatchButton = (buttonGroup, accelerator, ...args) => {
          const button = buttonGroup[accelerator];
          return typeof button === 'function'
            ? button(...args)
            : self['_era'].logger.warn('invalid accelerator: ' + accelerator);
        };
        self['_era'].dispatchButton._s = true;

        // load game
        await eraFs.loadScript('main.bundle.js');

        showInfo &&
          this.api.print(
            `\n程序集加载完成: ${new Date().getTime() - current}ms .`,
            {
              flush: true,
            },
          );

        try {
          await eraFs.mkdirs('sav');
        } catch (_) {
          // empty
        }

        this.api.resetParams();
        this.api.resetData();
        await this.api.loadGlobal();

        self.game ||= async () => {};

        this.game = self.game;
      } catch (e) {
        await this.api.printAndWait('游戏加载失败 ... ' + e.stack, {
          isParagraph: true,
        });
      }
      if (!this.game) {
        this.path = void 0;
        await Preferences.set({
          key: lastPathKey,
          value: void 0,
        });
      }
    } while (!this.game);
    if (this.game) {
      // write last path
      await Preferences.set({
        key: lastPathKey,
        value: this.path,
      });
      await Preferences.remove({ key: forcePickKey });
      if (showInfo) {
        this.api.print(
          [
            { isBr: true },
            this.staticData.gamebase.title,
            ' v',
            getGameVersion(this.staticData.gamebase.version),
            ' @ ',
            this.staticData.gamebase.gameCode.toString(),
            ' 加载成功!',
          ],
          { flush: true },
        );
      } else if (this.staticData._replace?.briefInformationAfterLoading) {
        this.api.print(
          [
            { isBr: true },
            this.staticData._replace.briefInformationAfterLoading,
          ],
          {
            flush: true,
          },
        );
      } else {
        this.api.print([
          { isBr: true },
          this.staticData._replace.briefInformationOnLoading,
          '.',
        ]);
      }
      this.api.println();
      let configFlag = true;
      while (configFlag) {
        this.api.printMultiColumns(
          ['开始游戏', '调整设置', '版本信息', '退出重选'].map((e, i, l) => ({
            accelerator: i + 1,
            config: {
              align: 'center',
              buttonType: 'info',
              fontSize: '18px',
              isButton: true,
              showAcc: false,
              width:
                this.config.window.orientation === 2
                  ? Math.floor(24 / l.length)
                  : 24,
            },
            content: e,
            type: 'button',
          })),
          { horizontalAlign: 'space-around' },
        );
        let temp;
        switch (await this.api.input({ hideInput: true })) {
          case 1:
            configFlag = false;
            break;
          case 2:
            await windowPlugin.setOrientation({
              value: '2',
            });
            temp = new Promise((resolve) =>
              connector.connect('_config', void 0, {
                key: '_config',
                handle: (config) => {
                  if (config) {
                    // 表单只覆盖 system/window，合并而不是整体替换，
                    // 避免旧表单未包含的字段被静默丢弃。
                    this.config = {
                      ...this.config,
                      ...config,
                      system: { ...this.config?.system, ...config.system },
                      window: { ...this.config?.window, ...config.window },
                    };
                    return this.saveConfig().then(() => {
                      this.syncConfig();
                      resolve();
                    });
                  }
                  resolve();
                  return Promise.resolve();
                },
              }),
            );
            temp.then(() =>
              windowPlugin.setOrientation({
                value: this.config.window.orientation.toString(),
              }),
            );
            break;
          case 3:
            await windowPlugin.setOrientation({
              value: '2',
            });
            temp = new Promise((resolve) =>
              connector.connect('_copyright', void 0, {
                key: '_copyright',
                handle: () => resolve(),
              }),
            );
            temp.then(() =>
              windowPlugin.setOrientation({
                value: this.config.window.orientation.toString(),
              }),
            );
            break;
          case 4:
            await Preferences.set({
              key: lastPathKey,
              value: void 0,
            });
            await Preferences.set({ key: forcePickKey, value: '1' });
            window.location.reload();
        }
        if (configFlag) {
          await this.api.clear(1);
        }
      }
    }
    if (this.game) {
      await this.api.clear();
      await this.game();
    }
  }
}

const era = new Era();

era
  .start()
  .then(() => era.api.print('\n[!ENGINE WARNING!] game ends!'))
  .catch((e) => {
    if (e instanceof QuitException) {
      App.exitApp().then();
    } else {
      era.error(e.message, e.stack);
    }
  })
  .then(() => era.api.print([], { flush: true }));
