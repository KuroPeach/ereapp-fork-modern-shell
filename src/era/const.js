const resTypeEnum = { image: 0, audio: 1 };

/** @type {Record<string,0|1>} */
const extNames = {};

extNames.gif = resTypeEnum.image;
extNames.jpeg = resTypeEnum.image;
extNames.jpg = resTypeEnum.image;
extNames.png = resTypeEnum.image;
extNames.svg = resTypeEnum.image;
extNames.webp = resTypeEnum.image;

extNames.flac = resTypeEnum.audio;
extNames.mp3 = resTypeEnum.audio;
extNames.wav = resTypeEnum.audio;
extNames.wma = resTypeEnum.audio;

const loggerLevelEnum = { debug: 0, error: 0, info: 0, warn: 0 };
Object.keys(loggerLevelEnum).forEach((k, i) => (loggerLevelEnum[k] = i));
loggerLevelEnum.keys = Object.keys(loggerLevelEnum);

class QuitException extends Error {}

export { extNames, loggerLevelEnum, QuitException, resTypeEnum };
