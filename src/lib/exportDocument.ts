import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const A4_WIDTH_PX = 794;
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const DM_SANS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&display=swap';

let cachedFontEmbedCSS: string | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function getEmbeddedDmSansCSS(): Promise<string> {
  if (cachedFontEmbedCSS !== null) {
    return cachedFontEmbedCSS;
  }
  try {
    const res = await fetch(DM_SANS_CSS_URL);
    if (!res.ok) return '';
    let cssText = await res.text();
    const matches = Array.from(cssText.matchAll(/url\(([^)]+)\)/g));
    const uniqueUrls = Array.from(
      new Set(matches.map((m) => m[1].replace(/^["']|["']$/g, '')))
    );

    const replacements = await Promise.all(
      uniqueUrls.map(async (fontUrl) => {
        try {
          const fontRes = await fetch(fontUrl);
          if (!fontRes.ok) return [fontUrl, fontUrl] as const;
          const blob = await fontRes.blob();
          const dataUrl = await blobToDataUrl(blob);
          return [fontUrl, dataUrl] as const;
        } catch {
          return [fontUrl, fontUrl] as const;
        }
      })
    );

    for (const [originalUrl, dataUrl] of replacements) {
      if (dataUrl !== originalUrl) {
        cssText = cssText.split(originalUrl).join(dataUrl);
      }
    }

    cachedFontEmbedCSS = cssText;
    return cssText;
  } catch {
    return '';
  }
}

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function renderNodeToHighResPng(
  node: HTMLElement
): Promise<{ dataUrl: string; widthPx: number; heightPx: number }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const widthPx = A4_WIDTH_PX;
  const heightPx = Math.max(1123, Math.ceil(node.scrollHeight));
  const safePixelRatio = heightPx > 2200 ? 2 : 3;
  const fontEmbedCSS = await getEmbeddedDmSansCSS();

  const dataUrl = await toPng(node, {
    cacheBust: true,
    backgroundColor: '#ffffff',
    width: widthPx,
    height: heightPx,
    pixelRatio: safePixelRatio,
    fontEmbedCSS,
    skipFonts: !fontEmbedCSS,
    style: {
      transform: 'none',
      transformOrigin: 'top left',
      margin: '0',
    },
  });

  return { dataUrl, widthPx, heightPx };
}

export async function exportDocumentAsPng(node: HTMLElement, filename: string): Promise<string> {
  const { dataUrl } = await renderNodeToHighResPng(node);
  triggerDownload(dataUrl, filename);
  return dataUrl;
}

export async function exportDocumentAsPdf(node: HTMLElement, filename: string): Promise<void> {
  const { dataUrl, widthPx, heightPx } = await renderNodeToHighResPng(node);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const imgHeightMm = (heightPx / widthPx) * A4_WIDTH_MM;

  if (imgHeightMm <= A4_HEIGHT_MM + 0.8) {
    pdf.addImage(dataUrl, 'PNG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, undefined, 'FAST');
  } else {
    let heightLeft = imgHeightMm;
    let position = 0;

    pdf.addImage(dataUrl, 'PNG', 0, position, A4_WIDTH_MM, imgHeightMm, undefined, 'FAST');
    heightLeft -= A4_HEIGHT_MM;

    while (heightLeft > 0.5) {
      position -= A4_HEIGHT_MM;
      pdf.addPage();
      pdf.addImage(dataUrl, 'PNG', 0, position, A4_WIDTH_MM, imgHeightMm, undefined, 'FAST');
      heightLeft -= A4_HEIGHT_MM;
    }
  }

  pdf.save(filename);
}
