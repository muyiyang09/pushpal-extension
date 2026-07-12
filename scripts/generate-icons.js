/**
 * 从 public/icon.svg 生成高清 PNG 图标（所有尺寸）
 * 用法：npm run generate-icons
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SVG_PATH = path.join(__dirname, '..', 'public', 'icon.svg');
const OUT_DIR = path.join(__dirname, '..', 'public', 'icon');
const SIZES = [16, 32, 48, 96, 128];

async function main() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const svgBuffer = fs.readFileSync(SVG_PATH);

  for (const size of SIZES) {
    const outPath = path.join(OUT_DIR, `${size}.png`);
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(outPath);
    const stat = fs.statSync(outPath);
    console.log(`  ✅ ${size}x${size}.png (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  console.log('\n🎉 高清图标生成完毕！位于 public/icon/');
}

main().catch((err) => {
  console.error('❌ 图标生成失败:', err.message);
  process.exit(1);
});
