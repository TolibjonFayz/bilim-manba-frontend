/**
 * Qisqa vertikal video (TikTok / Reels / Shorts) maqoladan: muqova rasmi,
 * audio boshidagi 30–60 soniya va subtitrlar. Hammasi brauzerda (canvas +
 * MediaRecorder) yasaladi — serverga yuk yo'q.
 *
 * Subtitr vaqti: audio maqola matnini (sarlavha + matn) bir tekis tezlikda
 * o'qiydi, shuning uchun har bir bo'lak boshlanishi = belgi o'rni / (belgilar
 * soni / davomiylik). Aniq emas, lekin bir-ikki gap ichida to'g'ri keladi.
 */

export type Segment = { text: string; start: number; end: number };

export const VIDEO_W = 1080;
export const VIDEO_H = 1920;
const FPS = 30;
export const OUTRO_SEC = 3.5;

/** Matn → subtitr bo'laklari (≤ max belgi), vaqtlari bilan */
export function buildSegments(
  text: string,
  totalSeconds: number,
  max = 70,
): Segment[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || !totalSeconds) return [];
  const cps = clean.length / totalSeconds;
  const pieces: { text: string; at: number }[] = [];
  const re = /[^.!?]+[.!?]*\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const sentence = m[0];
    let offset = m.index;
    // Uzun gap — vergul yoki bo'shliqda bo'linadi
    let rest = sentence;
    while (rest.trim().length > max) {
      let cut = rest.lastIndexOf(", ", max);
      if (cut < max * 0.4) cut = rest.lastIndexOf(" ", max);
      if (cut <= 0) cut = max;
      else cut += 1;
      pieces.push({ text: rest.slice(0, cut).trim(), at: offset });
      offset += cut;
      rest = rest.slice(cut);
    }
    if (rest.trim()) pieces.push({ text: rest.trim(), at: offset });
  }
  return pieces.map((p, i) => ({
    text: p.text,
    start: p.at / cps,
    end: (pieces[i + 1]?.at ?? clean.length) / cps,
  }));
}

/** Klip uzunligi: maqsadga eng yaqin bo'lak oxiri (gap o'rtasida uzilmasin) */
export function clipEnd(segments: Segment[], target: number, audioSec: number) {
  const limit = Math.min(target, audioSec);
  let best = 0;
  for (const s of segments) {
    if (s.end <= limit + 1.5) best = s.end;
    else break;
  }
  return Math.min(best || limit, audioSec);
}

/** Brauzer qaysi formatda yoza oladi: MP4 (Instagram uchun) afzal */
export function pickMime(): string {
  const list = [
    "video/mp4;codecs=avc1.640028,mp4a.40.2",
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  if (typeof MediaRecorder === "undefined") return "";
  return list.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > width && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const FONT = '"Space Grotesk", "Segoe UI", Arial, sans-serif';

export type FrameInput = {
  img: HTMLImageElement | null;
  title: string;
  category?: string | null;
  segments: Segment[];
  clip: number; // audio qismi (s)
  t: number; // hozirgi vaqt (s)
};

/** Bitta kadr */
export function drawFrame(ctx: CanvasRenderingContext2D, f: FrameInput) {
  const W = VIDEO_W;
  const H = VIDEO_H;
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, W, H);

  // Fon: muqova, sekin yaqinlashadi (Ken Burns)
  if (f.img) {
    const total = f.clip + OUTRO_SEC;
    const z = 1.06 + 0.12 * Math.min(1, f.t / total);
    const s = Math.max(W / f.img.width, H / f.img.height) * z;
    const w = f.img.width * s;
    const h = f.img.height * s;
    ctx.drawImage(f.img, (W - w) / 2, (H - h) / 2 - f.t * 2, w, h);
  }
  // Pastga qarab qorayish — matn o'qilsin
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(5,8,20,0.55)");
  g.addColorStop(0.35, "rgba(5,8,20,0.15)");
  g.addColorStop(0.6, "rgba(5,8,20,0.55)");
  g.addColorStop(1, "rgba(5,8,20,0.92)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Yuqori: progress chizig'i
  const p = Math.min(1, f.t / f.clip);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(60, 70, W - 120, 8);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(60, 70, (W - 120) * p, 8);

  // Brend + bo'lim
  ctx.textBaseline = "middle";
  ctx.font = `700 40px ${FONT}`;
  const brand = "📚 BILIM MANBA";
  const bw = ctx.measureText(brand).width + 56;
  // Instagram Reels sarlavhasi ostida qolmasin — pastroqda
  roundRect(ctx, 60, 285, bw, 76, 38);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillText(brand, 88, 324);
  if (f.category) {
    ctx.font = `600 34px ${FONT}`;
    const cw = ctx.measureText(f.category).width + 48;
    roundRect(ctx, 60 + bw + 16, 289, cw, 68, 34);
    ctx.fillStyle = "rgba(250,204,21,0.92)";
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.fillText(f.category, 60 + bw + 40, 324);
  }

  if (f.t < f.clip) {
    // Sarlavha (doim yuqorida, kichikroq)
    ctx.font = `700 54px ${FONT}`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 18;
    const tl = wrap(ctx, f.title, W - 225).slice(0, 4);
    tl.forEach((l, i) => ctx.fillText(l, 60, 455 + i * 68));
    ctx.shadowBlur = 0;

    // Subtitr: hozirgi bo'lak, katta va markazda-pastda
    const seg =
      f.segments.find((s) => f.t >= s.start && f.t < s.end) ??
      f.segments.filter((s) => s.start <= f.t).pop();
    if (seg) {
      ctx.font = `700 72px ${FONT}`;
      // O'ngdagi Instagram tugmalaridan chetda: chapga surilgan
      const lines = wrap(ctx, seg.text, W - 330).slice(0, 4);
      const lh = 92;
      const top = H * 0.58 - (lines.length * lh) / 2;
      const cx = (W - 105) / 2;
      const boxW =
        Math.max(...lines.map((l) => ctx.measureText(l).width)) + 80;
      roundRect(ctx, cx - boxW / 2, top - 30, boxW, lines.length * lh + 60, 32);
      ctx.fillStyle = "rgba(0,0,0,0.62)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      lines.forEach((l, i) => ctx.fillText(l, cx, top + lh / 2 + i * lh));
      ctx.textAlign = "left";
    }

    // Pastki yozuv
    ctx.font = `600 40px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    // Pastdagi Instagram izohi ustida, chapda
    ctx.fillText("🎧 Davomi — bilimmanba.uz", 60, H - 435);
  } else {
    // Yakuniy kadr
    const a = Math.min(1, (f.t - f.clip) / 0.5);
    ctx.fillStyle = `rgba(5,8,20,${0.75 * a})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = `700 64px ${FONT}`;
    ctx.fillText("To'liq maqola, audio va test:", W / 2, H * 0.4);
    ctx.font = `800 104px ${FONT}`;
    ctx.fillStyle = "#facc15";
    ctx.fillText("bilimmanba.uz", W / 2, H * 0.49);
    ctx.font = `600 56px ${FONT}`;
    ctx.fillStyle = "#fff";
    ctx.fillText("Telegram: @bilim_manba", W / 2, H * 0.58);
    ctx.font = `500 44px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText("Har kuni bitta qiziq maqola", W / 2, H * 0.65);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }
}

/** Rasmni CORS bilan yuklash (Cloudinary ruxsat beradi) — xato bo'lsa null */
export function loadImage(src?: string | null): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Real vaqtda yozish: audio o'ynaydi, kadrlar chiziladi, MediaRecorder
 * yozadi. Davomiyligi = klip + yakuniy kadr. onProgress(0..1).
 */
export async function recordVideo(opts: {
  canvas: HTMLCanvasElement;
  audio: ArrayBuffer;
  frame: Omit<FrameInput, "t">;
  onProgress?: (p: number) => void;
}): Promise<{ blob: Blob; mime: string }> {
  const mime = pickMime();
  if (!mime) throw new Error("Bu brauzer video yoza olmaydi — Chrome'dan foydalaning");
  const { canvas, frame } = opts;
  const ctx = canvas.getContext("2d")!;
  const actx = new AudioContext();
  const buf = await actx.decodeAudioData(opts.audio.slice(0));
  const src = actx.createBufferSource();
  src.buffer = buf;
  const gain = actx.createGain();
  const dest = actx.createMediaStreamDestination();
  src.connect(gain);
  gain.connect(dest);

  const stream = canvas.captureStream(FPS);
  stream.addTrack(dest.stream.getAudioTracks()[0]!);
  const rec = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 5_000_000,
    audioBitsPerSecond: 160_000,
  });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));

  const total = frame.clip + OUTRO_SEC;
  drawFrame(ctx, { ...frame, t: 0 });
  rec.start(1000);
  const t0 = actx.currentTime + 0.05;
  src.start(t0, 0);
  // Klip oxirida ovoz silliq so'nadi
  gain.gain.setValueAtTime(1, t0 + Math.max(0, frame.clip - 0.6));
  gain.gain.linearRampToValueAtTime(0, t0 + frame.clip);
  src.stop(t0 + frame.clip + 0.1);

  await new Promise<void>((resolve) => {
    // setInterval — fon tabda ham ishlaydi (requestAnimationFrame to'xtaydi)
    const iv = setInterval(() => {
      const t = Math.max(0, actx.currentTime - t0);
      drawFrame(ctx, { ...frame, t: Math.min(t, total) });
      opts.onProgress?.(Math.min(1, t / total));
      if (t >= total) {
        clearInterval(iv);
        resolve();
      }
    }, 1000 / FPS);
  });
  rec.stop();
  await done;
  await actx.close();
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(parts, { type: mime.split(";")[0] }), mime };
}
