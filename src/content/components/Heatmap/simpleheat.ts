/**
 * simpleheat — a tiny JavaScript library for drawing heatmaps with Canvas.
 * Ported to TypeScript from https://github.com/mourner/simpleheat
 */

type GradientConfig = Record<number, string>;
type DataPoint = [number, number, number]; // [x, y, value]

export default class SimpleHeat {
  private _canvas: HTMLCanvasElement;
  private _ctx: CanvasRenderingContext2D;
  private _width: number;
  private _height: number;
  private _max = 1;
  private _data: DataPoint[] = [];
  private _circle?: HTMLCanvasElement;
  private _r = 0;
  private _grad?: Uint8ClampedArray;

  defaultRadius = 25;
  defaultGradient: GradientConfig = {
    0.4: 'blue',
    0.6: 'cyan',
    0.7: 'lime',
    0.8: 'yellow',
    1.0: 'red',
  };

  constructor(canvas: HTMLCanvasElement) {
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this._width = canvas.width;
    this._height = canvas.height;
  }

  data(data: DataPoint[]): this {
    this._data = data;
    return this;
  }

  max(max: number): this {
    this._max = max;
    return this;
  }

  add(point: DataPoint): this {
    this._data.push(point);
    return this;
  }

  clear(): this {
    this._data = [];
    return this;
  }

  radius(r: number, blur?: number): this {
    const b = blur ?? 15;
    const circle = (this._circle = document.createElement('canvas'));
    const ctx = circle.getContext('2d')!;
    const r2 = (this._r = r + b);

    circle.width = circle.height = r2 * 2;
    ctx.shadowOffsetX = ctx.shadowOffsetY = r2 * 2;
    ctx.shadowBlur = b;
    ctx.shadowColor = 'black';
    ctx.beginPath();
    ctx.arc(-r2, -r2, r, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.fill();

    return this;
  }

  resize(): void {
    this._width = this._canvas.width;
    this._height = this._canvas.height;
  }

  gradient(grad: GradientConfig): this {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);

    canvas.width = 1;
    canvas.height = 256;
    for (const stop in grad) {
      gradient.addColorStop(+stop, grad[+stop]);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, 256);
    this._grad = ctx.getImageData(0, 0, 1, 256).data;

    return this;
  }

  draw(minOpacity?: number): this {
    if (!this._circle) this.radius(this.defaultRadius);
    if (!this._grad) this.gradient(this.defaultGradient);

    const ctx = this._ctx;
    ctx.clearRect(0, 0, this._width, this._height);

    for (let i = 0, len = this._data.length; i < len; i++) {
      const p = this._data[i];
      ctx.globalAlpha = Math.min(
        Math.max(p[2] / this._max, minOpacity ?? 0.05),
        1,
      );
      ctx.drawImage(this._circle!, p[0] - this._r, p[1] - this._r);
    }

    const colored = ctx.getImageData(0, 0, this._width, this._height);
    this._colorize(colored.data, this._grad!);
    ctx.putImageData(colored, 0, 0);

    return this;
  }

  private _colorize(pixels: Uint8ClampedArray, gradient: Uint8ClampedArray): void {
    for (let i = 0, len = pixels.length; i < len; i += 4) {
      const j = pixels[i + 3] * 4;
      if (j) {
        pixels[i] = gradient[j];
        pixels[i + 1] = gradient[j + 1];
        pixels[i + 2] = gradient[j + 2];
      }
    }
  }
}
