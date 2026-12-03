import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { args, config, mediaName, measure, openPage, output, recordMetadata, saveVideo, waitForEmbeds, work } from './capture.mjs';

const frameFile = (index) => `frame-${String(index).padStart(6, '0')}.jpg`;
const destination = (device) => join(output, 'videos', mediaName(`${device}.mp4`));
const videoWork = (device) => join(work, `navigation-${device}`);

function buildTimeline(layout, device) {
  const timeline = [];
  const chapters = [];
  const { fps } = config;
  let y = 0;

  function hold(seconds, action) {
    const count = Math.round(seconds * fps);
    for (let index = 0; index < count; index++) {
      timeline.push({ y, action: index === 0 ? action : undefined, check: index === count - 1 ? action : undefined });
    }
  }

  function go(target, speed) {
    const distance = target - y;
    if (!distance) return;
    const ramp = Math.min(0.56, Math.abs(distance) / (speed * 0.95));
    const duration = Math.abs(distance) / speed + ramp;
    const count = Math.max(3, Math.ceil(duration * fps));
    const interval = ramp / duration;
    // Integrate a cosine velocity ramp into the cruise speed at each end.
    const accelerate = (t) => (t - interval * Math.sin(Math.PI * t / interval) / Math.PI) / 2;
    const progress = (t) => {
      if (t < interval) return accelerate(t) / (1 - interval);
      if (t > 1 - interval) return 1 - accelerate(1 - t) / (1 - interval);
      return (t - interval / 2) / (1 - interval);
    };
    for (let index = 1; index <= count; index++) {
      timeline.push({ y: Math.round(y + distance * progress(index / count)) });
    }
    y = target;
  }

  chapters.push({ name: 'hero', frame: 0, y });
  hold(config.heroHold);
  for (const stop of layout.tour) {
    const target = Math.max(y, stop.y);
    go(target, stop.speed ?? config[device].scrollSpeed);
    chapters.push({ name: stop.name, frame: timeline.length, y });
    if (y < layout.max) hold(stop.hold ?? config.hold);
    for (const action of stop.actions ?? []) hold(action.hold, action);
  }
  go(layout.max, config[device].scrollSpeed);
  hold(config.footerHold);
  return { timeline, chapters };
}

export async function navigation(browser, device, shouldEncode) {
  const session = await openPage(browser, device, true);
  const { page, context } = session;
  try {
    const layout = await measure(page, device);
    const { timeline, chapters } = buildTimeline(layout, device);
    const cdp = await context.newCDPSession(page);
    const folder = videoWork(device);
    await mkdir(folder, { recursive: true });
    const frames = args['frame-limit'] ? Math.min(Number(args['frame-limit']), timeline.length) : timeline.length;
    const proof = [];
    let maxScrollError = 0;
    let embedReady = false;
    let usePlaywright = false;
    let buffer;
    console.log(`${device}: ${frames} quadros · ${(frames / config.fps).toFixed(2)} s`);
    for (let index = 0; index < frames; index++) {
      const { y, action, check } = timeline[index];
      const time = (config.introOffset ?? 0) + index * 1000 / config.fps;
      const tapped = !!action && device === 'mobile';
      if (tapped) {
        const box = await page.locator(action.selector).first().boundingBox();
        if (!box) throw new Error(`Controle ausente para toque: ${action.selector}`);
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      }
      const state = await page.evaluate(({ time, y, action, tapped }) => window.__portfolioFrame(time, y, action, tapped),
        { time, y, action, tapped });
      if (!embedReady && layout.embeds.some((embed) => embed.top < y + layout.height && embed.bottom > y)) {
        await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 40 });
        await waitForEmbeds(session);
        embedReady = true;
      }
      maxScrollError = Math.max(maxScrollError, Math.abs(state.y - y));
      if (check) {
        const actual = await page.evaluate((check) => window.__portfolioProof(check), check);
        const expected = check.equals ?? check.open ?? true;
        if (actual !== expected) throw new Error(`Estado inesperado após ${check.selector}: ${actual} (esperado ${expected})`);
        proof.push({ frame: index, selector: check.selector, actual });
      }
      if (!buffer || state.changed) {
        if (!usePlaywright) {
          const { data } = await cdp.send('Page.captureScreenshot', {
            format: 'jpeg', quality: 98, fromSurface: true, captureBeyondViewport: false, optimizeForSpeed: true,
          });
          buffer = Buffer.from(data, 'base64');
        }
        if (index === 0) {
          const { width, height } = await sharp(buffer).metadata();
          usePlaywright = width !== layout.width * layout.dpr || height !== layout.height * layout.dpr;
        }
        if (usePlaywright) buffer = await page.screenshot({ type: 'jpeg', quality: 98, scale: 'device' });
      }
      await writeFile(join(folder, frameFile(index)), buffer);
      if (index % 120 === 0 || index === frames - 1) console.log(`${device}: ${index + 1}/${frames} · ${state.y}px`);
    }
    if (maxScrollError > 2) throw new Error(`Deslocamento inesperado de até ${maxScrollError}px`);
    await writeFile(join(folder, 'timeline.json'), JSON.stringify({
      frames, planned: timeline.length, fps: config.fps, chapters, interactions: proof, maxScrollError,
    }, null, 2));
    await recordMetadata(session, device, 'video');
  } finally {
    await context.close();
  }
  if (shouldEncode) await encode(device);
}

export async function encode(device) {
  const folder = videoWork(device);
  const { frames, planned, fps } = JSON.parse(await readFile(join(folder, 'timeline.json'), 'utf8'));
  if (frames !== planned) throw new Error(`Sequência incompleta em ${device}: ${frames}/${planned}`);
  await saveVideo(
    ['-framerate', String(fps), '-start_number', '0', '-i', join(folder, 'frame-%06d.jpg')],
    ['-frames:v', String(frames), '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1',
      '-color_range', 'tv', '-r', String(fps)],
    destination(device),
  );
  console.log(destination(device));
}
