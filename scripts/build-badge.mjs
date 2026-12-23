/**
 * Generates public/badge/listed-in-title-24-directory.png, the image listed
 * raters can put on their own sites. The SVG below is the source.
 *
 *   node scripts/build-badge.mjs
 *
 * Keep the filename and the 220x56 display size (lib/badge.ts). Both are pasted
 * into pages we cannot edit, so changing either breaks badges already out there.
 *
 * It says "listed" and draws nothing else on purpose: no checkmark, seal, star
 * or shield. /terms says the site does not certify, endorse or verify anyone,
 * and a mark like that would claim otherwise on the rater's own homepage.
 *
 * The lettering uses whatever Helvetica or Arial this machine has, so look at
 * the PNG after regenerating it.
 */
import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const OUT = fileURLToPath(new URL('../public/badge/listed-in-title-24-directory.png', import.meta.url))

const WIDTH = 220
const HEIGHT = 56
const SCALE = 2

// sRGB equivalents of the tokens in app/globals.css; librsvg cannot read oklch().
const SURFACE = '#ffffff'
const INK = '#111827'
const BODY = '#4b5563'
const ACCENT = '#1d4ed8'

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <clipPath id="sheet"><rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="4"/></clipPath>
  <g clip-path="url(#sheet)">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="${SURFACE}"/>
    <rect width="6" height="${HEIGHT}" fill="${ACCENT}"/>
  </g>
  <rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="4" fill="none" stroke="${INK}"/>
  <g font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
    <text x="18" y="21" font-size="13" font-weight="500" fill="${BODY}">Listed in the</text>
    <text x="18" y="43.5" font-size="23.5" font-weight="700" letter-spacing="-0.4" fill="${INK}">Title <tspan fill="${ACCENT}">24</tspan> Directory</text>
  </g>
</svg>`

await mkdir(dirname(OUT), { recursive: true })
const { width, height, size } = await sharp(Buffer.from(svg))
  .png({ palette: true, compressionLevel: 9 })
  .toFile(OUT)

console.log(`${OUT}\n${width}x${height}, ${size} bytes`)
