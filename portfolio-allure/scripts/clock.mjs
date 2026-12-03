// Installed before application code in the main document. Third-party frames use
// their own real clock so their network resources can load while capture is paused.
export function installCaptureClock() {
  if (window.top !== window) return;
  const epoch = Date.now();
  const nativeFrame = window.requestAnimationFrame.bind(window);
  let now = 0;
  let lastRefresh = 0;
  let nextId = 0;
  let rafs = new Map();
  const timers = new Map();
  const cssStarts = new WeakMap();
  const nativeAnimate = Element.prototype.animate;

  Element.prototype.animate = function (...parameters) {
    const animation = nativeAnimate.apply(this, parameters);
    animation.pause();
    animation.currentTime = 0;
    cssStarts.set(animation, now);
    return animation;
  };

  const schedule = (callback, delay, repeat, args) => {
    const period = Math.max(1, Number(delay) || 0);
    const id = ++nextId;
    timers.set(id, { time: now + period, period: repeat ? period : 0, callback, args });
    return id;
  };
  Date.now = () => epoch + Math.round(now);
  Object.defineProperty(performance, 'now', { value: () => now });
  window.setTimeout = (callback, delay, ...args) => schedule(callback, delay, false, args);
  window.setInterval = (callback, delay, ...args) => schedule(callback, delay, true, args);
  window.clearInterval = window.clearTimeout = (id) => timers.delete(id);
  window.requestAnimationFrame = (callback) => {
    const id = ++nextId;
    rafs.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = (id) => rafs.delete(id);

  function runTimers(until) {
    let due;
    do {
      due = [...timers].filter(([, timer]) => timer.time <= until)
        .sort(([, first], [, second]) => first.time - second.time)[0];
      if (due) {
        const [id, timer] = due;
        now = timer.time;
        if (timer.period) timer.time += timer.period;
        else timers.delete(id);
        timer.callback(...timer.args);
      }
    } while (due);
    now = until;
  }

  function sampleCss(time) {
    let changed = false;
    for (const animation of document.getAnimations()) {
      if (animation.playState === 'finished') continue;
      changed = true;
      if (!cssStarts.has(animation)) {
        cssStarts.set(animation, time);
        animation.pause();
      }
      const elapsed = Math.max(0, time - cssStarts.get(animation));
      const end = animation.effect?.getComputedTiming().endTime ?? Infinity;
      if (elapsed >= end) animation.finish();
      else animation.currentTime = elapsed;
    }
    return changed;
  }

  window.__portfolioProof = (action) => {
    if (action.text) return document.querySelector(action.text)?.textContent.trim();
    if (action.attribute) return document.querySelector(action.attribute)?.getAttribute(action.name);
    if (action.state) return document.querySelector(action.state)?.matches('dialog[open], details[open]');
    return true;
  };

  window.__portfolioFrame = async (target, y, action, tapped) => {
    const originalY = scrollY;
    if (y !== originalY) {
      window.scrollTo({ top: y, behavior: 'instant' });
      document.dispatchEvent(new Event('scroll', { bubbles: true }));
      window.ScrollTrigger?.update();
    }
    if (action) {
      if (!tapped) {
        const element = document.querySelector(action.selector);
        if (!element) throw new Error(`Interação indisponível: ${action.selector}`);
        const { top, bottom, width, height } = element.getBoundingClientRect();
        if (!width || !height || top >= innerHeight || bottom <= 0) throw new Error(`Controle fora do quadro: ${action.selector}`);
        element.click();
      }
      const dialog = action.state && document.querySelector(action.state);
      if (dialog?.open) await Promise.all([...dialog.querySelectorAll('img[src]')].map((image) => image.decode()));
    }
    const started = sampleCss(now);
    const interval = 1000 / 60;
    while (lastRefresh + interval <= target + 0.001) {
      lastRefresh += interval;
      runTimers(lastRefresh);
      const callbacks = rafs;
      rafs = new Map();
      for (const [id, callback] of callbacks) {
        if (callbacks.has(id)) callback(now);
      }
    }
    runTimers(target);
    // Give the real rendering engine a chance to deliver IntersectionObserver
    // entries while the animation clock remains at the requested frame.
    if (y !== originalY || action || target === 0) {
      await new Promise((resolve) => nativeFrame(() => nativeFrame(resolve)));
    }
    const animated = sampleCss(target);
    return { y: scrollY, changed: y !== originalY || !!action || started || animated };
  };
}
