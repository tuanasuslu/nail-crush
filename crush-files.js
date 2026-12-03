/* The Crush Files. Slot coordinates are measured from the supplied 1080 × 1350 overlays. */
const CrushFiles = (() => {
  const width = 1080;
  const height = 1350;
  const paper = '#4a1220';
  const cream = '#f3e9df';
  const templates = {
    1: { overlay: 'nc_01_overlay.png', slots: [[321, 369, 498, 664, 60]] },
    2: { overlay: 'nc_02_overlay.png', slots: [[111, 419, 417, 555, 50], [603, 413, 416, 555, 45]] },
    4: { overlay: 'nc_04_overlay.png', slots: [[180, 280, 330, 440, 40], [570, 275, 330, 440, 35],
      [180, 759, 330, 440, 40], [570, 759, 330, 440, 35]] }
  };
  const defaultCrop = Object.freeze({ zoom: 1, horizontal: 0.5, vertical: 0.5 });

  function image(src) {
    return new Promise((resolve, reject) => {
      const result = new Image();
      result.onload = () => resolve(result);
      result.onerror = () => reject(new Error('Could not open image.'));
      result.src = src;
    });
  }

  async function withSource(photo, draw) {
    if (!photo.original) return draw(await image(photo.legacySource || photo.src));
    const url = URL.createObjectURL(photo.original);
    try {
      return draw(await image(url));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function cropRect(photo, crop = defaultCrop) {
    const sourceWidth = photo.naturalWidth;
    const sourceHeight = photo.naturalHeight;
    const w = Math.min(sourceWidth, sourceHeight * 3 / 4) / crop.zoom;
    const h = w * 4 / 3;
    return {
      x: (sourceWidth - w) * crop.horizontal,
      y: (sourceHeight - h) * crop.vertical,
      w, h
    };
  }

  function paint(ctx, photo, crop, x, y, w, h) {
    const frame = cropRect(photo, crop);
    const fitWidth = Math.min(frame.w, frame.h * w / h);
    const fitHeight = fitWidth * h / w;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = cream;
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(photo, frame.x + (frame.w - fitWidth) / 2,
      frame.y + (frame.h - fitHeight) / 2, fitWidth, fitHeight, x, y, w, h);
  }

  function preview(photo, crop) {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 640;
    paint(canvas.getContext('2d'), photo, crop, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  // Original vector artwork. Uses the same motifs and space as the template pack.
  const motifs = {
    1: '<g transform="translate(833 65) scale(1.75)"><path d="M37 49V23a13 13 0 0 1 26 0v26" fill="none" stroke="#f3e9df" stroke-width="8"/><path d="M50 116 11 76C-14 40 26 20 50 45c24-25 64-5 39 31Z" fill="#d51c38" stroke="#f3e9df" stroke-width="4"/><path d="M31 49c-10-5-17 1-17 9" fill="none" stroke="#f3a8c6" stroke-width="3"/><path d="M50 60a7 7 0 0 1 3 13l3 13H44l3-13a7 7 0 0 1 3-13Z" fill="#4a1220"/></g>',
    2: '<g transform="translate(838 48) scale(2.1) rotate(12 50 45)"><path d="M48 22C27-4 0 9 2 34c1 21 24 42 46 58L39 66l12-12-11-12 8-20Z" fill="#ed859e"/><path d="M54 23C70-1 102 7 101 32c-1 21-22 42-49 61l-7-25 13-14-12-13Z" fill="#d95173"/><path d="M14 30c1-8 9-12 16-10m36 10c6-11 16-10 21-7" fill="none" stroke="#f3e9df" stroke-linecap="round" stroke-width="3"/></g>',
    4: '<g transform="translate(852 28) scale(1.9)" fill="none" stroke="#f3e9df" stroke-width="3"><path d="M51 25C24 7 7 10 11 22c3 9 21 9 40 3Zm0 0C75 5 97 9 94 21c-3 10-25 10-43 4Z"/><path d="M51 25 36 42m15-17 18 18M51 26C49 48 32 52 26 63m25-37c3 19 23 23 29 36"/><circle cx="27" cy="79" r="17" fill="#821b3a"/><circle cx="79" cy="79" r="17" fill="#821b3a"/><path d="M18 77a9 9 0 0 1 7-7m45 7a9 9 0 0 1 7-7" stroke-linecap="round"/></g>'
  };

  function artwork(count, slots) {
    const strips = slots.map(([x, y, , h, w], i) => {
      const holes = [];
      const pitch = Math.round(w * 0.72);
      for (let top = y + pitch / 2; top < y + h - pitch / 2; top += pitch) {
        holes.push(`<rect x="${x - w * .78}" y="${top}" width="${w * .33}" height="${pitch * .39}" rx="2" fill="#b28b88"/>`);
      }
      return `<rect x="${x - w}" y="${y}" width="${w}" height="${h}" fill="#26151b"/>
        <path d="M${x - w * .25} ${y}v${h}" stroke="#69454d"/>
        ${holes.join('')}<text x="${x - w * .27}" y="${y + h - 11}" fill="#f3e9df" font-family="monospace" font-size="12" text-anchor="end">0${i + 1}</text>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${strips.join('')}${motifs[count]}</svg>`;
    return image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  }

  async function render(photos) {
    const count = photos.length;
    const {overlay, slots} = templates[count];
    const layers = Promise.all([image(overlay), artwork(count, slots)]);
    // Register the rejection handler while the original photos are decoding.
    const decodedLayers = layers.catch(error => ({error}));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      for (const [i, photo] of photos.entries()) {
        const [x, y, w, h] = slots[i];
        await withSource(photo, source => paint(ctx, source, photo.crop, x, y, w, h));
      }
      const result = await decodedLayers;
      if (result.error) throw result.error;
      for (const layer of result) ctx.drawImage(layer, 0, 0);
      return await new Promise((resolve, reject) => canvas.toBlob(
        blob => blob ? resolve(blob) : reject(new Error('Could not create PNG.')), 'image/png'));
    } finally {
      canvas.width = canvas.height = 1;
    }
  }

  return { cropRect, defaultCrop, image, paint, preview, render, withSource };
})();
