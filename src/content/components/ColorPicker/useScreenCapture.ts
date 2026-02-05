import { useCallback, useRef } from 'react';

interface ScreenCaptureResult {
  imageData: ImageData;
  width: number;
  height: number;
  dpr: number;
}

export function useScreenCapture() {
  const cacheRef = useRef<ScreenCaptureResult | null>(null);

  const capture = useCallback(async (): Promise<ScreenCaptureResult> => {
    // Request screenshot from background script
    const response = await chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' });

    if (response.error) {
      throw new Error(response.error);
    }

    const dataUrl: string = response.dataUrl;
    const dpr = window.devicePixelRatio || 1;

    // Load image from data URL
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = dataUrl;
    });

    // Draw to offscreen canvas and extract ImageData
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not get 2d context');

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, img.width, img.height);

    const result: ScreenCaptureResult = {
      imageData,
      width: img.width,
      height: img.height,
      dpr,
    };

    cacheRef.current = result;
    return result;
  }, []);

  const getPixelColor = useCallback((clientX: number, clientY: number): string | null => {
    const cached = cacheRef.current;
    if (!cached) return null;

    const { imageData, dpr } = cached;
    const px = Math.round(clientX * dpr);
    const py = Math.round(clientY * dpr);

    if (px < 0 || py < 0 || px >= imageData.width || py >= imageData.height) {
      return null;
    }

    const offset = (py * imageData.width + px) * 4;
    const r = imageData.data[offset];
    const g = imageData.data[offset + 1];
    const b = imageData.data[offset + 2];

    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }, []);

  const getCachedData = useCallback(() => cacheRef.current, []);

  return { capture, getPixelColor, getCachedData };
}
