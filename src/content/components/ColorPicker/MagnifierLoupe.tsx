import { useRef, useEffect } from 'react';

interface MagnifierLoupeProps {
  x: number;
  y: number;
  imageData: ImageData | null;
  dpr: number;
  hex: string;
}

const GRID_SIZE = 11; // 11x11 pixels
const PIXEL_SIZE = 10; // each pixel drawn at 10x zoom
const CANVAS_SIZE = GRID_SIZE * PIXEL_SIZE; // 110px
const HALF_GRID = Math.floor(GRID_SIZE / 2);

export default function MagnifierLoupe({ x, y, imageData, dpr, hex }: MagnifierLoupeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageData) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = Math.round(x * dpr);
    const centerY = Math.round(y * dpr);

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw each pixel in the grid
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const sx = centerX + (gx - HALF_GRID);
        const sy = centerY + (gy - HALF_GRID);

        if (sx >= 0 && sy >= 0 && sx < imageData.width && sy < imageData.height) {
          const offset = (sy * imageData.width + sx) * 4;
          const r = imageData.data[offset];
          const g = imageData.data[offset + 1];
          const b = imageData.data[offset + 2];
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        } else {
          ctx.fillStyle = '#1a1a24';
        }

        ctx.fillRect(gx * PIXEL_SIZE, gy * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
      }
    }

    // Draw grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * PIXEL_SIZE, 0);
      ctx.lineTo(i * PIXEL_SIZE, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * PIXEL_SIZE);
      ctx.lineTo(CANVAS_SIZE, i * PIXEL_SIZE);
      ctx.stroke();
    }

    // Draw crosshair on center pixel
    const cx = HALF_GRID * PIXEL_SIZE;
    const cy = HALF_GRID * PIXEL_SIZE;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 1, cy + 1, PIXEL_SIZE - 2, PIXEL_SIZE - 2);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, cy, PIXEL_SIZE, PIXEL_SIZE);
  }, [x, y, imageData, dpr]);

  // Position the loupe offset from cursor so it doesn't sit under the pointer
  const loupeX = x + 20;
  const loupeY = y + 20;

  // Keep loupe within viewport
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const totalW = CANVAS_SIZE + 4; // border
  const totalH = CANVAS_SIZE + 32; // border + label

  const finalX = loupeX + totalW > viewW ? x - totalW - 10 : loupeX;
  const finalY = loupeY + totalH > viewH ? y - totalH - 10 : loupeY;

  return (
    <div
      className="magnifier-loupe"
      style={{
        transform: `translate(${finalX}px, ${finalY}px)`,
      }}
    >
      <div className="magnifier-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="magnifier-canvas"
        />
      </div>
      <div className="magnifier-label">
        <span
          className="magnifier-swatch"
          style={{ background: hex }}
        />
        <span className="magnifier-hex">{hex.toUpperCase()}</span>
      </div>
    </div>
  );
}
