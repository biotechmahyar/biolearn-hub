import { LAB_EXPERIMENTS } from "./experiments";
import { warmLabelTextures } from "./labels";

export interface PreloadProgress {
  percent: number;
  label: string;
}

const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 16);
  });

function checkWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const lose = (gl as WebGLRenderingContext).getExtension?.("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

async function loadFonts() {
  try {
    const anyDoc = document as Document & { fonts?: FontFaceSet };
    if (!anyDoc.fonts) return;
    const loads: Promise<unknown>[] = [
      anyDoc.fonts.ready,
      anyDoc.fonts.load("bold 46px Vazirmatn").catch(() => undefined),
    ];
    await Promise.race([
      Promise.all(loads),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch {
    /* fonts are optional */
  }
}

/**
 * Downloads / prepares every file the 3D lab needs BEFORE the scene starts:
 * browser WebGL check, Persian font, station label textures (and with them the
 * experiment data), then a couple of frames so the browser finishes decoding
 * before the first WebGL draw. Progress is reported as 0..100.
 */
export async function preloadLab(onProgress: (p: PreloadProgress) => void): Promise<void> {
  const total = 5;
  let done = 0;
  const report = (label: string) => {
    onProgress({ percent: Math.round((done / total) * 100), label });
  };

  report("بررسی مرورگر و فعال بودن WebGL…");
  await nextFrame();
  if (!checkWebGL()) {
    throw new Error("مرورگر شما WebGL را پشتیبانی نمی‌کند یا آن را غیرفعال کرده است. لطفاً از مرورگر دیگری مثل Chrome استفاده کنید.");
  }
  done++;
  report("دانلود فونت فارسی و قالب‌های صفحه…");
  await nextFrame();
  await loadFonts();
  done++;

  report(`دانلود اطلاعات ${LAB_EXPERIMENTS.length} آزمایشگاه…`);
  await nextFrame();
  // Force the experiment catalogue through JSON so decoding happens now.
  JSON.parse(JSON.stringify(LAB_EXPERIMENTS.map((e) => ({ id: e.id, title: e.title, steps: e.steps }))));
  done++;

  report("دانلود و ساخت برچسب‌ها و بافت‌های صحنه…");
  await nextFrame();
  warmLabelTextures();
  done++;

  report("آماده‌سازی صحنهٔ سه‌بعدی…");
  await nextFrame();
  await nextFrame();
  done++;
  onProgress({ percent: 100, label: "آماده است!" });
  await nextFrame();
}
