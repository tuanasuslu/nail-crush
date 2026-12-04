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

  // Keep the existing artwork and geometry, but draw it directly on canvas.
  // This avoids relying on SVG image decoding in mobile WebKit.
  function drawArtwork(ctx, count, slots) {
    for (const [i, [x, y, , h, w]] of slots.entries()) {
      ctx.fillStyle = '#26151b';
      ctx.fillRect(x - w, y, w, h);
      ctx.strokeStyle = '#69454d';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - w * .25, y); ctx.lineTo(x - w * .25, y + h); ctx.stroke();
      const pitch = Math.round(w * .72);
      ctx.fillStyle = '#b28b88';
      for (let top = y + pitch / 2; top < y + h - pitch / 2; top += pitch) {
        const hx = x - w * .78, hw = w * .33, hh = pitch * .39;
        if (typeof ctx.roundRect === 'function') { ctx.beginPath(); ctx.roundRect(hx, top, hw, hh, 2); ctx.fill(); }
        else ctx.fillRect(hx, top, hw, hh);
      }
      ctx.fillStyle = cream; ctx.font = '12px monospace'; ctx.textAlign = 'right';
      ctx.fillText('0' + (i + 1), x - w * .27, y + h - 11);
    }
    const path = (d, fill, stroke, weight = 1, round = false) => {
      const p = new Path2D(d);
      if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.lineCap = round ? 'round' : 'butt'; ctx.stroke(p); }
    };
    ctx.save();
    try {
      if (count === 1) {
        ctx.translate(833, 65); ctx.scale(1.75, 1.75);
        path('M37 49V23a13 13 0 0 1 26 0v26', null, cream, 8);
        path('M50 116 11 76C-14 40 26 20 50 45c24-25 64-5 39 31Z', '#d51c38', cream, 4);
        path('M31 49c-10-5-17 1-17 9', null, '#f3a8c6', 3);
        path('M50 60a7 7 0 0 1 3 13l3 13H44l3-13a7 7 0 0 1 3-13Z', paper);
      } else if (count === 2) {
        ctx.translate(838, 48); ctx.scale(2.1, 2.1);
        ctx.translate(50, 45); ctx.rotate(Math.PI / 15); ctx.translate(-50, -45);
        path('M48 22C27-4 0 9 2 34c1 21 24 42 46 58L39 66l12-12-11-12 8-20Z', '#ed859e');
        path('M54 23C70-1 102 7 101 32c-1 21-22 42-49 61l-7-25 13-14-12-13Z', '#d95173');
        path('M14 30c1-8 9-12 16-10m36 10c6-11 16-10 21-7', null, cream, 3, true);
      } else {
        ctx.translate(852, 28); ctx.scale(1.9, 1.9);
        path('M51 25C24 7 7 10 11 22c3 9 21 9 40 3Zm0 0C75 5 97 9 94 21c-3 10-25 10-43 4Z', null, cream, 3);
        path('M51 25 36 42m15-17 18 18M51 26C49 48 32 52 26 63m25-37c3 19 23 23 29 36', null, cream, 3);
        for (const x of [27, 79]) {
          ctx.beginPath(); ctx.arc(x, 79, 17, 0, Math.PI * 2);
          ctx.fillStyle = '#821b3a'; ctx.fill(); ctx.strokeStyle = cream; ctx.lineWidth = 3; ctx.stroke();
        }
        path('M18 77a9 9 0 0 1 7-7m45 7a9 9 0 0 1 7-7', null, cream, 3, true);
      }
    } finally { ctx.restore(); }
  }

  async function pngBlob(canvas) {
    try {
      if (typeof canvas.toBlob === 'function') {
        const blob = await new Promise((resolve, reject) => {
          try { canvas.toBlob(resolve, 'image/png'); } catch (error) { reject(error); }
        });
        if (blob?.size) return blob;
      }
    } catch (error) { console.warn('PNG blob encoding failed; trying data URL.', error); }
    const url = canvas.toDataURL('image/png');
    if (!url.startsWith('data:image/png;base64,')) throw new Error('Could not encode PNG.');
    const raw = atob(url.slice(url.indexOf(',') + 1));
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    if (!bytes.length) throw new Error('Empty PNG.');
    return new Blob([bytes], {type:'image/png'});
  }

  async function renderAttempt(photos, previewsOnly) {
    const count = photos.length;
    const template = templates[count];
    if (!template || photos.some(photo => !photo)) throw new Error('Invalid finalist selection.');
    const {overlay, slots} = template;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
      for (const [i, photo] of photos.entries()) {
        const [x, y, w, h] = slots[i];
        // The saved preview already includes the user's crop; never crop it twice.
        const drawPreview = async () => paint(ctx, await image(photo.src), defaultCrop, x, y, w, h);
        if (previewsOnly) await drawPreview();
        else {
          try { await withSource(photo, source => paint(ctx, source, photo.crop || defaultCrop, x, y, w, h)); }
          catch (error) { console.warn('Using saved crop for a finalist.', error); await drawPreview(); }
        }
      }
      ctx.drawImage(await image(overlay), 0, 0);
      if (typeof Path2D === 'function') drawArtwork(ctx, count, slots);
      else ctx.drawImage(await artwork(count, slots), 0, 0);
      return await pngBlob(canvas);
    } finally { canvas.width = canvas.height = 1; }
  }

  async function render(photos) {
    try { return await renderAttempt(photos, false); }
    catch (error) {
      console.warn('Full-resolution export failed; retrying with saved crops.', error);
      return renderAttempt(photos, true);
    }
  }

  return { cropRect, defaultCrop, image, paint, preview, render, withSource };
})();
