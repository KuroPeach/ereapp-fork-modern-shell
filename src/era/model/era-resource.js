import { extNames, resTypeEnum } from '@/era/const';

class EraResource {
  /** @type {string} */
  path;
  /** @type {number} */
  x;
  /** @type {number} */
  y;
  /** @type {number} */
  width;
  /** @type {number} */
  height;
  /** @type {number} */
  posX;
  /** @type {number} */
  posY;
  /** @type {number} */
  type;
  /** @type {string} */
  cache;

  /**
   * @param {string} path
   * @param {number} [x]
   * @param {number} [y]
   * @param {number} [width]
   * @param {number} [height]
   * @param {number} [posX]
   * @param {number} [posY]
   */
  constructor(path, x, y, width, height, posX, posY) {
    this.path = path;
    switch (
      (this.type =
        extNames[this.path.substring(this.path.lastIndexOf('.') + 1)])
    ) {
      case resTypeEnum.image:
        this.x = x || 0;
        this.y = y || 0;
        this.width = width || 0;
        this.height = height || 0;
        this.posX = posX || 0;
        this.posY = posY || 0;
        break;
      case resTypeEnum.audio:
        break;
      default:
        throw new Error(`unsupported resource! ${path}`);
    }
  }
}

export default EraResource;
