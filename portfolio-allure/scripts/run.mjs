import { args, launch, names, stills } from './capture.mjs';

const modes = ['all', 'inspect', 'screenshots', 'frames', 'navigation', 'encode', 'showcase', 'verify'];
if (!modes.includes(args.mode)) throw new Error(`Modo inválido: ${args.mode}`);
if (args.still && args.mode !== 'screenshots') throw new Error('--still requer o modo screenshots.');
if (args.mode === 'all' && names.length === 1) {
  throw new Error('Use --mode screenshots ou --mode navigation para capturar somente um dispositivo.');
}

if (['all', 'inspect', 'screenshots', 'frames', 'navigation'].includes(args.mode)) {
  const browser = await launch();
  try {
    for (const device of names) {
      if (['all', 'inspect', 'screenshots'].includes(args.mode)) {
        await stills(browser, device, args.mode === 'inspect');
      }
      if (['all', 'frames', 'navigation'].includes(args.mode)) {
        const { navigation } = await import('./navigation.mjs');
        await navigation(browser, device, args.mode !== 'frames');
      }
    }
  } finally {
    await browser.close();
  }
}
if (args.mode === 'all' || args.mode === 'showcase') {
  const { showcase } = await import('./showcase.mjs');
  await showcase();
}
if (args.mode === 'encode') {
  const { encode } = await import('./navigation.mjs');
  for (const device of names) await encode(device);
}
if (args.mode === 'verify') {
  const { verify } = await import('./verify.mjs');
  await verify();
}
