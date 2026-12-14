const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'public', 'images');
const MAX_DIM = 2048;
const MIN_SIZE = 80 * 1024; // 小于 80KB 已足够小，跳过
const EXT_RE = /\.(webp|jpe?g|png)$/i;

let processed = 0, skipped = 0, failed = 0;
let totalBefore = 0, totalAfter = 0;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.isFile()) yield p;
  }
}

(async () => {
  for (const file of walk(ROOT)) {
    if (!EXT_RE.test(file)) continue;
    const size = fs.statSync(file).size;
    totalBefore += size;
    if (size < MIN_SIZE) { skipped++; totalAfter += size; continue; }
    try {
      const meta = await sharp(file, { failOn: 'none' }).metadata();
      let pipeline = sharp(file, { failOn: 'none' });
      if (meta.width && meta.height && Math.max(meta.width, meta.height) > MAX_DIM) {
        if (meta.width >= meta.height) pipeline = pipeline.resize({ width: MAX_DIM });
        else pipeline = pipeline.resize({ height: MAX_DIM });
      }
      const ext = path.extname(file).toLowerCase();
      if (ext === '.webp') pipeline = pipeline.webp({ quality: 80, effort: 4 });
      else if (ext === '.jpg' || ext === '.jpeg') pipeline = pipeline.jpeg({ quality: 78, mozjpeg: true });
      else pipeline = pipeline.png({ quality: 80, compressionLevel: 9 });
      const out = await pipeline.toBuffer();
      await fs.promises.writeFile(file, out);
      totalAfter += out.length;
      processed++;
      if (processed % 30 === 0) console.log('progress:', processed, 'files');
    } catch (e) {
      totalAfter += size;
      failed++;
      console.log('FAILED:', path.basename(file), '-', String(e.message).split('\n')[0]);
    }
  }
  console.log('\n=== RESULT ===');
  console.log('processed:', processed, '| skipped(<80KB):', skipped, '| failed:', failed);
  console.log('before:', (totalBefore / 1048576).toFixed(1), 'MB -> after:', (totalAfter / 1048576).toFixed(1), 'MB');
  console.log('reduced:', (((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1), '%');
})();
