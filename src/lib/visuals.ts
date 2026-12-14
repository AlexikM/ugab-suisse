/**
 * The poster and the two Instagram pictures of an event, drawn from its fiche.
 *
 * The Comité fills in an event once, in the Studio. This module turns that
 * fiche into three pictures — an A4 poster, a post and a story — so that the
 * date on the poster cannot differ from the date on the site: there is one
 * place where it is written, and everything else is drawn from it.
 *
 * It draws on a canvas, in the visitor's browser, on the page
 * `/evenements/<event>/visuels/`. No image service and no server: the picture
 * is made on the editor's own machine and saved from there, which is why
 * nothing here appears in the privacy policy.
 *
 * Kept free of the DOM apart from the drawing context it is handed, so that
 * the two decisions worth testing — where a line breaks, and how large a title
 * may be — are tested without a browser. See `tests/content/visuals.test.ts`.
 */

export const visualFormats = {
  affiche: { width: 2480, height: 3508, safeTop: 0, safeBottom: 0, photograph: 0.56 },
  post: { width: 1080, height: 1350, safeTop: 0, safeBottom: 0, photograph: 0.54 },
  // Instagram lays its own controls over the top and bottom of a story, so
  // nothing that has to be read goes there.
  story: { width: 1080, height: 1920, safeTop: 180, safeBottom: 240, photograph: 0.6 },
} as const;

export type VisualFormat = keyof typeof visualFormats;

export const isVisualFormat = (value: string | null): value is VisualFormat =>
  value !== null && value in visualFormats;

/** What a picture says. Every string arrives already written for the reader. */
export interface VisualContent {
  /** « UGAB » and « Comité Suisse », beside the mark. */
  organisation: [string, string];
  /** « Mardi 27 octobre 2026 · 18:30 ». */
  when: string;
  title: string;
  location: string;
  address: string | null;
  pricing: string | null;
  /** Where to find out more: the site's address, without the scheme. */
  site: string;
}

export interface VisualPalette {
  ground: string;
  groundSoft: string;
  text: string;
  accent: string;
}

export interface VisualFonts {
  display: string;
  body: string;
}

/** Anything a canvas can draw; only its size is read here. */
export interface VisualImage {
  width: number;
  height: number;
}

export interface VisualAssets<Image extends VisualImage> {
  mark: Image | null;
  photograph: Image | null;
}

type Measure = (text: string) => number;

/**
 * Breaks a text into lines no wider than `maxWidth`. A single word wider than
 * the line is left whole on its own line: cutting « Bienfaisance » in two is
 * worse than letting the caller choose a smaller size, which `fitTitle` does.
 */
export function wrapLines(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];
  let line = '';
  // French sets a space before « ? », « ! », « : » and « ; » and after « « ».
  // Those spaces never break: a line that begins with a question mark is the
  // first thing anybody notices on a poster.
  const words = text
    .trim()
    .replace(/\s+([?!:;»])/g, '\u00a0$1')
    .replace(/(«)\s+/g, '$1\u00a0')
    .split(/[ \t\n\r]+/)
    .filter(Boolean);
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (line !== '' && measure(candidate) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** At most `maxLines` lines; the last one says that something was left out. */
export function clampLines(lines: string[], maxLines: number): string[] {
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[\s,;:.]+$/, '')}…`;
  return kept;
}

/**
 * The largest size, from `sizes` in the order given, at which the title holds
 * in `maxLines` lines with no word overflowing. A title too long for the
 * smallest size is set at the smallest and cut, rather than shrunk until
 * nobody can read it from across a room.
 */
export function fitTitle(
  title: string,
  maxWidth: number,
  maxLines: number,
  sizes: readonly number[],
  measureAt: (size: number) => Measure,
): { size: number; lines: string[] } {
  for (const size of sizes) {
    const measure = measureAt(size);
    const lines = wrapLines(title, maxWidth, measure);
    if (lines.length <= maxLines && lines.every((line) => measure(line) <= maxWidth)) {
      return { size, lines };
    }
  }
  const size = sizes[sizes.length - 1];
  return { size, lines: clampLines(wrapLines(title, maxWidth, measureAt(size)), maxLines) };
}

/** The slice of an image that fills a box without distorting it. */
export function coverCrop(image: VisualImage, boxWidth: number, boxHeight: number) {
  const scale = Math.max(boxWidth / image.width, boxHeight / image.height);
  const width = boxWidth / scale;
  const height = boxHeight / scale;
  return { x: (image.width - width) / 2, y: (image.height - height) / 2, width, height };
}

/**
 * Draws one picture. Everything is measured in units of a 1080-wide picture, so
 * the poster is the post's design at print size rather than a second design.
 */
export function drawVisual<Image extends VisualImage & CanvasImageSource>(
  ctx: CanvasRenderingContext2D,
  format: VisualFormat,
  content: VisualContent,
  assets: VisualAssets<Image>,
  palette: VisualPalette,
  fonts: VisualFonts,
): void {
  const { width, height, safeTop, safeBottom, photograph } = visualFormats[format];
  const u = width / 1080;
  const pad = 72 * u;
  const inner = width - 2 * pad;
  const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`;

  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, 0, width, height);

  // The photograph, when the Comité supplied one, fading into the ground so
  // that the text below never sits on a picture nobody has seen in advance.
  const pictureHeight = Math.round(height * photograph);
  if (assets.photograph) {
    const crop = coverCrop(assets.photograph, width, pictureHeight);
    ctx.drawImage(
      assets.photograph,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      width,
      pictureHeight,
    );
    const top = ctx.createLinearGradient(0, 0, 0, pictureHeight * 0.4);
    top.addColorStop(0, `${palette.ground}cc`);
    top.addColorStop(1, `${palette.ground}00`);
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, width, pictureHeight * 0.4);
    const bottom = ctx.createLinearGradient(0, pictureHeight * 0.45, 0, pictureHeight);
    bottom.addColorStop(0, `${palette.ground}00`);
    bottom.addColorStop(1, `${palette.ground}ff`);
    ctx.fillStyle = bottom;
    ctx.fillRect(0, pictureHeight * 0.45, width, pictureHeight * 0.55 + 1);
  } else {
    ctx.fillStyle = palette.groundSoft;
    ctx.fillRect(0, 0, width, pictureHeight);
    const fade = ctx.createLinearGradient(0, 0, 0, pictureHeight);
    fade.addColorStop(0, `${palette.ground}00`);
    fade.addColorStop(1, `${palette.ground}ff`);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, pictureHeight + 1);
  }

  // Who is inviting: the mark and the name, top left.
  const markSize = 92 * u;
  const headTop = pad + safeTop * u;
  let nameLeft = pad;
  if (assets.mark) {
    ctx.drawImage(assets.mark, pad, headTop, markSize, markSize);
    nameLeft = pad + markSize + 24 * u;
  }
  ctx.fillStyle = palette.text;
  ctx.font = font(700, 34 * u, fonts.display);
  ctx.fillText(content.organisation[0], nameLeft, headTop + 40 * u);
  ctx.fillStyle = palette.accent;
  ctx.font = font(600, 24 * u, fonts.display);
  ctx.fillText(content.organisation[1].toUpperCase(), nameLeft, headTop + 78 * u);

  // The announcement, built from the bottom up so that it always ends at the
  // same place whatever the length of the title.
  const measureWith = (weight: number, size: number, family: string): Measure => {
    return (text) => {
      ctx.font = font(weight, size, family);
      return ctx.measureText(text).width;
    };
  };

  const title = fitTitle(
    content.title,
    inner,
    4,
    [96, 84, 72, 62, 54].map((size) => size * u),
    (size) => measureWith(700, size, fonts.display),
  );
  const whenSize = 32 * u;
  const locationSize = 42 * u;
  const detailSize = 34 * u;
  const whenLines = clampLines(
    wrapLines(content.when.toUpperCase(), inner, measureWith(600, whenSize, fonts.display)),
    2,
  );
  const locationLines = clampLines(
    wrapLines(content.location, inner, measureWith(700, locationSize, fonts.body)),
    2,
  );
  const addressLines = content.address
    ? clampLines(wrapLines(content.address, inner, measureWith(400, detailSize, fonts.body)), 2)
    : [];
  const pricingLines = content.pricing
    ? clampLines(wrapLines(content.pricing, inner, measureWith(700, detailSize, fonts.body)), 2)
    : [];

  const blocks: Array<{
    lines: string[];
    size: number;
    leading: number;
    weight: number;
    family: string;
    colour: string;
    alpha: number;
    gapAfter: number;
  }> = [
    {
      lines: whenLines,
      size: whenSize,
      leading: 1.3,
      weight: 600,
      family: fonts.display,
      colour: palette.accent,
      alpha: 1,
      gapAfter: 28 * u,
    },
    {
      lines: title.lines,
      size: title.size,
      leading: 1.1,
      weight: 700,
      family: fonts.display,
      colour: palette.text,
      alpha: 1,
      gapAfter: 40 * u,
    },
    {
      lines: locationLines,
      size: locationSize,
      leading: 1.25,
      weight: 700,
      family: fonts.body,
      colour: palette.text,
      alpha: 1,
      gapAfter: 8 * u,
    },
    {
      lines: addressLines,
      size: detailSize,
      leading: 1.3,
      weight: 400,
      family: fonts.body,
      colour: palette.text,
      alpha: 0.82,
      gapAfter: 20 * u,
    },
    {
      lines: pricingLines,
      size: detailSize,
      leading: 1.3,
      weight: 700,
      family: fonts.body,
      colour: palette.accent,
      alpha: 1,
      gapAfter: 0,
    },
  ].filter((block) => block.lines.length > 0);

  const footSize = 30 * u;
  const footBaseline = height - pad - safeBottom * u;
  const ruleTop = footBaseline - footSize - 36 * u;
  const blockHeight = blocks.reduce(
    (sum, block, index) =>
      sum +
      block.lines.length * block.size * block.leading +
      (index < blocks.length - 1 ? block.gapAfter : 0),
    0,
  );

  let y = ruleTop - 44 * u - blockHeight;
  for (const block of blocks) {
    ctx.font = font(block.weight, block.size, block.family);
    ctx.fillStyle = block.colour;
    ctx.globalAlpha = block.alpha;
    for (const line of block.lines) {
      // The baseline sits a cap-height below the top of the line box.
      ctx.fillText(line, pad, y + block.size * 0.86);
      y += block.size * block.leading;
    }
    y += block.gapAfter;
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = palette.accent;
  ctx.fillRect(pad, ruleTop, 120 * u, 3 * u);
  ctx.fillStyle = palette.text;
  ctx.font = font(700, footSize, fonts.body);
  ctx.fillText(content.site, pad, footBaseline);
}
