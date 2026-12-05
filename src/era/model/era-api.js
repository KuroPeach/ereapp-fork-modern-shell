import { loggerLevelEnum, QuitException, resTypeEnum } from '@/era/const';
import eraSet from '@/era/model/apis/era-set';
import EraApiBase from '@/era/model/era-api-base';
import eraFs from '@/era/model/era-fs';
import windowPlugin from '@/era/window-plugin';
import connector from '@/js/utils/connector';
import {
  fuckOffUtf8Bom,
  getNumber,
  safelyGetObjectEntry,
  simplifiedStack,
  toLowerCase,
} from '@/js/utils/value-utils';

export default class EraApi extends EraApiBase {
  add(k, v) {
    if (!v) {
      return this.get(k);
    }
    return this.set(k, v, true);
  }

  addCharacter(...ids) {
    const ret = ids.map((charaId) => {
      let src = charaId,
        dst = charaId;
      if (charaId.length === 2) {
        dst = charaId[0];
        src = charaId[1];
      }
      if (!this.staticData.chara[src]) {
        return false;
      }
      if (this.data.callname[dst] !== undefined) {
        this.data.no = this.data.no.filter((e) => e !== dst);
      }
      this.data.no.push(dst);
      this.data.maxbase[dst] = {};
      this.data.base[dst] = {};
      this.data.abl[dst] = {};
      this.data.talent[dst] = {};
      this.data.cflag[dst] = {};
      this.data.cstr[dst] = {};
      this.data.equip[dst] = {};
      this.data.mark[dst] = {};
      this.data.exp[dst] = {};
      this.data.juel[dst] = {};
      this.data.callname[dst] = {};
      this.data.relation[dst] = {};
      if (this.staticData.base !== undefined) {
        ['base', 'maxbase'].forEach((t) =>
          Object.values(this.staticData.base).forEach(
            (k) =>
              (this.data[t][dst][k] =
                safelyGetObjectEntry(
                  this.staticData.chara,
                  `${src}.base.${k}`,
                ) ?? 0),
          ),
        );
      }
      EraApi.initCharaTable
        .filter((t) => this.staticData[t] !== undefined)
        .forEach((t) =>
          Object.values(this.staticData[t]).forEach(
            (k) =>
              (this.data[t][dst][k] =
                safelyGetObjectEntry(
                  this.staticData.chara,
                  `${src}.${t}.${k}`,
                ) ?? 0),
          ),
        );
      if (this.staticData.cstr !== undefined) {
        Object.values(this.staticData.cstr).forEach(
          (v) =>
            (this.data.cstr[dst][v] =
              safelyGetObjectEntry(this.staticData.chara, `${src}.cstr.${v}`) ??
              ''),
        );
      }
      Object.entries(this.era.extendedTables).forEach(([t, type]) => {
        if (type === EraApi.tableType.chara) {
          this.data[t][dst] = {};
          Object.values(this.staticData[t]).forEach(
            (k) =>
              (this.data[t][dst][k] =
                safelyGetObjectEntry(
                  this.staticData.chara,
                  `${src}.${t}.${k}`,
                ) ?? 0),
          );
        }
      });
      this.data.callname[dst][-1] = this.staticData.chara[src].name;
      this.data.callname[dst][-2] =
        this.staticData.chara[src].callname ?? this.staticData.chara[src].name;
      Object.entries(this.staticData.relationship.callname)
        .filter(([k]) => k.startsWith(`${dst}|`) || k.endsWith(`|${dst}`))
        .forEach(([k, v]) => {
          const [_from, _to] = k.split('|');
          if (
            this.data.callname[_from] !== undefined &&
            this.data.callname[_to] !== undefined
          ) {
            this.data.callname[_from][_to] = v;
          }
        });
      Object.entries(this.staticData.relationship.relation)
        .filter(([k]) => k.startsWith(`${dst}|`) || k.endsWith(`|${dst}`))
        .forEach(([k, v]) => {
          const [_from, _to] = k.split('|').map(Number);
          if (
            this.data.relation[_from] !== undefined &&
            this.data.relation[_to] !== undefined
          ) {
            this.data.relation[_from][_to] = v;
            if (
              _to !== this.staticData.gamebase.defaultChara &&
              this.staticData.relationship.relation[`${_to}|${_from}`] ===
                undefined
            ) {
              this.data.relation[_to][_from] = v;
            }
          }
        });
      this.data.love[dst] = 0;
      return true;
    });
    if (ids.length === 1) {
      return ret[0];
    }
    return ret;
  }

  addCharacterForTrain(...ids) {
    ids
      .filter((cid) => !this.data.tequip[cid])
      .forEach((cid) => {
        this.data.deltabase[cid] = {};
        this.data.tequip[cid] = {};
        this.data.tcvar[cid] = {};
        this.data.palam[cid] = {};
        this.data.gotjuel[cid] = {};
        this.data.source[cid] = {};
        this.data.delta[cid] = {};
        this.data.stain[cid] = {};
        this.data.ex[cid] = {};
        this.data.nowex[cid] = {};
        Object.values(this.staticData.base).forEach(
          (v) => (this.data.deltabase[cid][v] = 0),
        );
        ['tequip', 'tcvar', 'source', 'stain'].forEach((t) => {
          if (this.staticData[t] !== undefined) {
            Object.values(this.staticData[t]).forEach(
              (v) => (this.data[t][cid][v] = 0),
            );
          }
        });
        if (this.staticData.juel !== undefined) {
          Object.values(this.staticData.juel).forEach(
            (v) =>
              (this.data.palam[cid][v] =
                this.data.delta[cid][v] =
                this.data.gotjuel[cid][v] =
                  0),
          );
        }
        if (this.staticData.ex !== undefined) {
          Object.values(this.staticData.ex).forEach(
            (v) => (this.data.ex[cid][v] = this.data.nowex[cid][v] = 0),
          );
        }
      });
  }

  beginTrain(...ids) {
    if (!this.data.tequip) {
      this.data.deltabase = {};
      this.data.tequip = {};
      this.data.tflag = {};
      this.data.tcvar = {};
      this.data.palam = {};
      this.data.delta = {};
      this.data.gotjuel = {};
      this.data.source = {};
      this.data.stain = {};
      this.data.ex = {};
      this.data.nowex = {};

      if (this.staticData.tflag !== undefined) {
        Object.values(this.staticData.tflag).forEach(
          (v) => (this.data.tflag[v] = 0),
        );
      }
    }
    this.addCharacterForTrain(...ids);
  }

  checkImage(...names) {
    if (names.length === 0) {
      return false;
    }
    names = names.map(toLowerCase);
    const ret = names.map(
      (e) => this.res[e] && this.res[e].type === resTypeEnum.image,
    );
    if (names.length === 1) {
      return ret[0];
    }
    return ret;
  }

  async clear(lineCount) {
    if (safelyGetObjectEntry(this.config, 'system.disableClear')) {
      return this.totalLines;
    }
    if (lineCount !== 0 && this.isContinue) {
      await this.waitAnyKey({ fromClear: true });
    }
    return await this.clearScreen(lineCount);
  }

  drawLine(config) {
    config ||= {};
    const data = { config };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('drawLine', data);
    return this.addTotalLines();
  }

  endTrain() {
    this.getCharactersInTrain().forEach((id) =>
      Object.entries(this.data.gotjuel[id]).forEach(
        ([k, v]) => (this.data.juel[id][k] += v),
      ),
    );
    delete this.data.deltabase;
    delete this.data.tequip;
    delete this.data.tflag;
    delete this.data.tcvar;
    delete this.data.palam;
    delete this.data.gotjuel;
    delete this.data.stain;
    delete this.data.ex;
    delete this.data.nowex;
    delete this.data.source;
    delete this.data.delta;
  }

  get(k) {
    return this.set(k);
  }

  getAllCharacters() {
    return Object.keys(this.staticData.chara).map(Number);
  }

  getAddedCharacters() {
    return Object.keys(this.data.base).map(Number);
  }

  getCharactersInTrain() {
    return Object.keys(this.data.tequip || {}).map(Number);
  }

  getLineCount() {
    return this.totalLines;
  }

  input(config) {
    this.inputKey = new Date().getTime().toString();
    config ||= {};
    return new Promise((resolve) => {
      connector.connect(
        'input',
        { config, inputKey: this.inputKey },
        {
          key: this.inputKey,
          handle: (ret) => {
            this.inputKey = undefined;
            const val = getNumber(ret.val);
            this.isContinue = ret.continue;
            if (
              !safelyGetObjectEntry(this.config, 'system.hideUserInput') &&
              !config['hideInput'] &&
              !config.any
            ) {
              this.print(val);
            }
            resolve(val);
          },
        },
      );
    });
  }

  async loadData(sav) {
    try {
      const tmp = JSON.parse(
        fuckOffUtf8Bom(await eraFs.readText(`sav/save${sav}.sav`)),
      );
      if (
        tmp.code !== undefined &&
        tmp.code !== this.staticData.gamebase.gameCode
      ) {
        this.era.error(
          `存档文件所属游戏ID（${tmp.code}）与GameBase（${this.staticData.gamebase.gameCode}）不匹配！请检查sav文件夹！`,
        );
      } else if (
        !tmp.version ||
        tmp.version < this.staticData.gamebase.allowVersion
      ) {
        this.era.error(`save${sav}.sav 版本过低（${tmp.version / 1000}）！`);
      } else {
        this.era.data = tmp;
        this.fillData();
        return true;
      }
    } catch (e) {
      this.era.error(e.message, e.stack);
    }
    return false;
  }

  async loadGlobal() {
    let globalFlag = false,
      resetFlag = false;
    try {
      globalFlag = await eraFs.exists('sav/global.sav');
    } catch (_) {
      // empty
    }
    if (globalFlag) {
      let invalidCode = false;
      try {
        const tmp = JSON.parse(
          fuckOffUtf8Bom(await eraFs.readText('sav/global.sav')),
        );
        if (
          tmp.code !== undefined &&
          tmp.code !== this.staticData.gamebase.gameCode
        ) {
          invalidCode = true;
          this.era.error(
            `global.sav 所属游戏ID（${tmp.code}）与GameBase（${this.staticData.gamebase.gameCode}）不匹配！请检查sav文件夹！`,
          );
        } else if (
          tmp.version === undefined ||
          tmp.version < this.staticData.gamebase.allowVersion
        ) {
          this.era.error(`global.sav版本过低（${tmp.version}）！已重新生成`);
          resetFlag = true;
        } else {
          this.era.global = tmp;
          Object.values(this.staticData.global).forEach(
            (k) => (this.global[k] ||= 0),
          );
        }
      } catch (_) {
        resetFlag = true;
      }
      if (invalidCode) {
        throw new QuitException();
      }
    } else {
      resetFlag = true;
    }
    if (resetFlag) {
      return await this.resetGlobal();
    }
    await this.listSaveFiles();
    return await this.saveGlobal();
  }

  isDebug() {
    return this.debug;
  }

  isLandscape() {
    return windowPlugin.isLandscape().then((r) => r.value);
  }

  logger = {
    assert(check, aim) {
      if (check !== aim) {
        const msg = `assert failed! aim val: ${aim}, got val: ${check}`;
        connector.connect('warn', {
          level: loggerLevelEnum.warn,
          message: msg,
          stack: simplifiedStack(),
        });
      }
    },
    debug(msg) {
      if (this.debug) {
        this.era.log(msg, simplifiedStack(), loggerLevelEnum.debug);
      }
    },
    error: this.era.error,
    info(msg) {
      this.era.log(msg, simplifiedStack());
    },
    warn(msg, stack) {
      if (stack === undefined) {
        stack = new Error().stack.split('\n');
        stack.splice(1, 1);
        stack = stack.join('\n');
      }
      this.era.log(msg, stack, loggerLevelEnum.warn);
    },
  };

  nextTurnInTrain() {
    this.getCharactersInTrain().forEach((id) => {
      Object.keys(this.data.deltabase[id]).forEach((k) => {
        this.data.base[id][k] += this.data.deltabase[id][k];
        this.data.deltabase[id][k] = 0;
        if (this.data.maxbase[id][k] > 0) {
          this.data.base[id][k] = Math.max(
            Math.min(this.data.base[id][k], this.data.maxbase[id][k]),
            0,
          );
        }
      });
      Object.keys(this.data.source[id]).forEach(
        (k) => (this.data.source[id][k] = 0),
      );
      Object.keys(this.data.delta[id]).forEach((k) => {
        this.data.palam[id][k] += this.data.delta[id][k];
        this.data.delta[id][k] = 0;
      });
      Object.keys(this.data.nowex[id]).forEach((k) => {
        this.data.ex[id][k] += this.data.nowex[id][k];
        this.data.nowex[id][k] = 0;
      });
    });
  }

  notify(content, title, type, duration) {
    connector.connect('notify', { content, title, type, duration });
  }

  playMusic(name, config) {
    if (typeof config !== 'object') {
      config = { loop: false };
    }
    const names = (Array.isArray(name) ? name : [name]).map(toLowerCase);
    for (const music of names) {
      if (this.res[music]?.path && this.res[music].type === resTypeEnum.audio) {
        connector.connect('playMusic', {
          path: this.res[music].path,
          config,
        });
        return true;
      }
    }
    return false;
  }

  print(...params) {
    if (
      !(params[1] || {}).flush &&
      !(params[1] || {}).__ui &&
      (params[0] === '' ||
        (Array.isArray(params[0]) && params[0].filter((e) => e).length === 0))
    ) {
      return this.println();
    }
    if (params[1] !== undefined && Array.isArray(params[1].dict)) {
      params[1].dict.forEach((entry) => {
        if (Array.isArray(params[0])) {
          params[0] = params[0].map((e) => {
            if (typeof e === 'object') {
              if (typeof e.content === 'string') {
                e.content = e.content.replace(...entry);
              }
              return e;
            }
            return e.replace(...entry);
          });
        } else {
          params[0] = params[0].replace(...entry);
        }
      });
    }
    this.text('print', ...params);
    return this.addTotalLines();
  }

  async printAndWait(content, config) {
    this.print(content, config);
    await this.waitAnyKey({ trigger: config?.trigger });
    return this.totalLines;
  }

  printButton(content, accelerator, config) {
    config ||= {};
    const data = {
      accelerator,
      config,
      content,
    };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    if (Array.isArray(config.dict)) {
      config.dict.forEach(
        (entry) => (data.content = data.content.replace(...entry)),
      );
    }
    connector.connect('printButton', data);
    return this.addTotalLines();
  }

  printImage(...args) {
    let names;
    let config = {};
    // printImage(names, config) when the second argument is a config object;
    // otherwise keep the legacy printImage(...names) behaviour.
    if (args.length === 1) {
      names = args[0];
    } else if (
      args[1] &&
      typeof args[1] === 'object' &&
      !Array.isArray(args[1]) &&
      args[1].names === undefined
    ) {
      names = args[0];
      config = args[1];
    } else {
      names = args;
    }
    const hotspots = Array.isArray(config.hotspots) ? config.hotspots : [];
    if (
      hotspots.length &&
      !safelyGetObjectEntry(this.config, 'system.resource')
    ) {
      const usableHotspots = hotspots.filter(
        (hotspot) =>
          hotspot &&
          hotspot.accelerator !== undefined &&
          hotspot.accelerator !== null,
      );
      if (usableHotspots.length) {
        const rowConfig = { ...config };
        delete rowConfig.hotspots;
        const rowWidth = Number(rowConfig.width);
        const validRowWidth =
          Number.isFinite(rowWidth) && rowWidth >= 1 && rowWidth <= 24
            ? Math.floor(rowWidth)
            : 24;
        rowConfig.width = validRowWidth;
        const buttonWidth = Math.max(
          1,
          Math.floor(validRowWidth / usableHotspots.length),
        );
        return this.printMultiColumns(
          usableHotspots.map((hotspot) => ({
            accelerator: hotspot.accelerator,
            config: { width: buttonWidth },
            content:
              hotspot.content || hotspot.title || String(hotspot.accelerator),
            type: 'button',
          })),
          rowConfig,
        );
      }
    }
    const data = {
      config,
      images: this.getImageObject(names),
    };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('printImage', data);
    return this.addTotalLines();
  }

  printInColRows(...objects) {
    this.inColRows('printInColRows', ...objects);
    return this.addTotalLines();
  }

  printLineChart(data) {
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('printLineChart', data);
    return this.addTotalLines();
  }

  println() {
    const data = {};
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('println', data);
    return this.addTotalLines();
  }

  printMultiColumns(objects, config) {
    config ||= {};
    const data = {
      columns: objects
        .filter((x) => typeof x === 'object' && x.type !== undefined)
        .map((x) => {
          if (x.type === 'image') {
            return {
              type: 'image',
              images: this.getImageObject(x.names),
              config: x.config || {},
            };
          } else if (x.type === 'image.whole') {
            return {
              type: 'image.whole',
              images: this.getWholeImage(x.names),
              config: x.config || {},
            };
          }
          return x;
        }),
      config,
    };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('printMultiCols', data);
    return this.addTotalLines();
  }

  printProgress(percentage, inContent, outContent, config) {
    config ||= {};
    const data = {
      config,
      inContent,
      outContent,
      percentage,
    };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('printProgress', data);
    return this.addTotalLines();
  }

  printWholeImage(name, config) {
    config ||= {};
    const data = {
      config,
      images: this.getWholeImage(name),
    };
    if (this.debug) {
      data._s = new Error().stack
        .split('\n')
        .slice(1)
        .map((e) => e.replace(/^\s+/, ''));
    }
    connector.connect('printWholeImage', data);
    return this.addTotalLines();
  }

  quit() {
    // this.era.quit();
    throw new QuitException();
  }

  removeCharacter(...ids) {
    const toRemove = [];
    this.data.no = this.data.no.filter((charaId) => {
      if (ids.indexOf(charaId) !== -1) {
        toRemove.push(charaId);
        return false;
      }
      for (const toId of ids) {
        delete this.data.relation[charaId][toId];
        delete this.data.callname[charaId][toId];
      }
      return true;
    });
    for (const charaId of toRemove) {
      delete this.data.maxbase[charaId];
      delete this.data.base[charaId];
      delete this.data.abl[charaId];
      delete this.data.talent[charaId];
      delete this.data.cflag[charaId];
      delete this.data.cstr[charaId];
      delete this.data.equip[charaId];
      delete this.data.mark[charaId];
      delete this.data.exp[charaId];
      delete this.data.juel[charaId];
      delete this.data.callname[charaId];
      delete this.data.relation[charaId];
      Object.entries(this.era.extendedTables).forEach(([t, type]) => {
        if (type === EraApi.tableType.chara) {
          delete this.data[t][charaId];
        }
      });
      delete this.data.callname[charaId];
      delete this.data.relation[charaId];
      delete this.data.love[charaId];
    }
  }

  replaceInColRows(...objects) {
    this.inColRows('replaceInColRows', ...objects);
    return this.totalLines;
  }

  replaceText(...params) {
    this.text('replaceText', ...params);
    return this.totalLines;
  }

  resetCharacter(...ids) {
    return this.addCharacter(...ids);
  }

  resetData() {
    this.era.data = {
      abl: {},
      base: {},
      callname: {},
      cflag: {},
      code: this.staticData.gamebase.gameCode,
      cstr: {},
      equip: {},
      exp: {},
      flag: {},
      item: {
        bought: -1,
        hold: {},
        price: {},
        sales: {},
      },
      juel: {},
      love: {},
      mark: {},
      maxbase: {},
      no: [],
      relation: {},
      source: {},
      talent: {},
      version: this.staticData.gamebase.version,
    };
    this.fillData();
    if (this.staticData.gamebase.defaultChara !== undefined) {
      this.addCharacter(this.staticData.gamebase.defaultChara);
    }
  }

  async resetGlobal() {
    this.era.global = {
      code: this.staticData.gamebase.gameCode,
      saves: {},
      version: this.staticData.gamebase.version,
    };
    Object.values(this.staticData.global || {}).forEach(
      (k) => (this.global[k] = 0),
    );
    await this.listSaveFiles();
    return await this.saveGlobal();
  }

  resumeMusic() {
    connector.connect('resumeMusic');
  }

  async rmData(sav) {
    try {
      delete this.global.saves[sav];
      await eraFs.remove(`sav/save${sav}.sav`);
      await this.saveGlobal();
    } catch (e) {
      this.era.error(e.message, e.stack);
      return false;
    }
    return true;
  }

  async saveData(sav, comment) {
    try {
      this.data.version = this.staticData.gamebase.version;
      this.data.code = this.staticData.gamebase.gameCode;
      const data = JSON.stringify(this.data),
        path = `sav/save${sav}.sav`;
      await eraFs.writeText(path, data);
      this.global.saves[sav] = comment;
      await this.saveGlobal();
    } catch (e) {
      this.era.error(e.message, e.stack);
      return false;
    }
    return true;
  }

  async saveGlobal() {
    try {
      this.global.version = this.staticData.gamebase.version;
      this.global.code = this.staticData.gamebase.gameCode;
      await eraFs.writeText('sav/global.sav', JSON.stringify(this.global));
    } catch (e) {
      this.era.error(e.message, e.stack);
      return false;
    }
    return true;
  }

  set(key, val, isAdd) {
    return eraSet.call(this, key, val, isAdd);
  }

  setAlign(textAlign) {
    connector.connect('setAlign', textAlign);
  }

  setBack(name, config) {
    if (typeof config !== 'object') {
      config = {};
    }
    const obj = this.getWholeImage(name)[0];
    connector.connect('setBack', { url: obj ? obj.src : void 0, ...config });
    this.allowWait = true;
  }

  setColor(color) {
    connector.connect('setColor', color);
  }

  setHorizontalAlign(align) {
    connector.connect('setHorizontalAlign', align);
  }

  setMask(name, config) {
    this.setOverlay(name, config);
  }

  setOffset(offset) {
    connector.connect('setOffset', offset);
  }

  setOverlay(name, config) {
    // 兼容 4.1.1 以前
    if (typeof config === 'number') {
      config = { opacity: config };
    } else if (typeof config !== 'object') {
      config = {};
    }
    const obj = this.getWholeImage(name)[0];
    connector.connect('setOverlay', { url: obj ? obj.src : void 0, ...config });
    this.allowWait = true;
  }

  setTitle(title) {
    connector.connect('setTitle', title);
  }

  setToBottom() {
    connector.connect('setToBottom');
    return this.addTotalLines();
  }

  setTrigger(trigger) {
    connector.connect('setTrigger', trigger);
  }

  setVerticalAlign(align) {
    connector.connect('setVerticalAlign', align);
  }

  setWidth(width) {
    connector.connect('setWidth', width);
  }

  stopMusic() {
    connector.connect('stopMusic');
  }

  toggleDebug() {
    this.debug = !this.debug;
    return this.debug;
  }

  async waitAnyKey(config) {
    config ||= {};
    if (this.allowWait || config.fromClear) {
      this.allowWait = false;
      await this.input({
        any: true,
        fromClear: config.fromClear,
        trigger: config.trigger,
        useRule: false,
      });
    }
  }
}
