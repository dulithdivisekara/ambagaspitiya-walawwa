/**
 * Captures a crisp UI-free PNG postcard directly from the WebGL canvas
 * without permanently enabling preserveDrawingBuffer.
 */
export function takePostcardSnapshot({ renderer, scene, camera, onDone }) {
  renderer.render(scene, camera);
  const src = renderer.domElement;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  ctx.drawImage(src, 0, 0);

  // Subtle heritage postcard watermark strip in bottom-right corner
  const pad = Math.round(out.width * 0.022);
  const fontSize = Math.max(14, Math.round(out.height * 0.026));
  const caption = 'අඹගස්පිටිය වලව්ව · Ambagaspitiya Walawwa';
  ctx.font = `600 ${fontSize}px Inter, -apple-system, sans-serif`;
  const metrics = ctx.measureText(caption);
  const pillW = metrics.width + fontSize * 1.4;
  const pillH = fontSize * 2.0;
  const px = out.width - pillW - pad;
  const py = out.height - pillH - pad;

  ctx.fillStyle = 'rgba(24, 20, 16, 0.56)';
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, pillH / 2);
  ctx.fill();

  ctx.fillStyle = '#f8f3ea';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(caption, px + pillW / 2, py + pillH / 2 + 1);

  const link = document.createElement('a');
  link.download = 'ambagaspitiya-walawwa-view.png';
  link.href = out.toDataURL('image/png');
  link.click();

  if (typeof onDone === 'function') onDone();
}
