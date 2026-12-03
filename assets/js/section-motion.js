(() => {
  if (!("IntersectionObserver" in window) || !("animate" in Element.prototype)) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const compactViewport = matchMedia("(max-width: 760px), (pointer: coarse)");
  const targets = document.querySelectorAll("[data-enter]");
  const played = new WeakSet();
  const active = new Map();
  const easeOut = "cubic-bezier(.22, .61, .36, 1)";

  const entrances = {
    label:   { distance: 24, opacity: .45, duration: 750 },
    title:   { distance: 64, opacity: .26, duration: 1050 },
    copy:    { distance: 44, opacity: .40, duration: 920, stagger: 100 },
    service: { distance: 60, opacity: .28, duration: 1020, stagger: 145 },
    profile: { distance: 47, opacity: .38, duration: 950, stagger: 130 },
    detail:  { distance: 39, opacity: .43, duration: 880, stagger: 105 },
    quote:   { distance: 53, opacity: .33, duration: 1030 },
    action:  { distance: 35, opacity: .46, duration: 860 },
    footer:  { distance: 37, opacity: .43, duration: 900, stagger: 110 },
    photo:   { inset: 43, opacity: .52, duration: 1120 },
    gallery: { inset: 45, opacity: .54, duration: 1070, stagger: 130 },
  };

  function animateEntry(target, type, entrance, compact, delay) {
    const { distance, inset, opacity, duration } = entrance;
    const options = { duration: compact ? Math.round(duration * .90) : duration, delay, easing: easeOut, fill: "backwards" };

    if (inset) {
      const gallery = type === "gallery";
      const media = gallery ? target.querySelector(".gallery-image") : target;
      const edge = Math.round(inset * (compact ? .74 : 1));
      const mask = target.hasAttribute("data-enter-reverse") ? `inset(0 0 0 ${edge}%)` : `inset(0 ${edge}% 0 0)`;
      const animations = [media.animate([
        { clipPath: mask, opacity },
        { clipPath: "inset(0 0 0 0)", opacity: 1 },
      ], options)];

      if (!gallery) {
        const image = media.querySelector("img");
        animations.push(image.animate([
          { transform: compact ? "scale(1.036)" : "scale(1.058)" },
          { transform: "scale(1)" },
        ], options));
      }
      return animations;
    }

    const rise = Math.round(distance * (compact ? .72 : 1));
    const animations = [target.animate([
      { opacity, translate: `0 ${rise}px` },
      { opacity: 1, translate: "0 0" },
    ], options)];

    const rule = type === "label" && target.querySelector(".eyebrow-rule");
    if (rule) animations.push(rule.animate([
      { transform: "scaleX(.12)", transformOrigin: "left" },
      { transform: "scaleX(1)", transformOrigin: "left" },
    ], options));

    return animations;
  }

  const observer = new IntersectionObserver(entries => {
    if (reducedMotion.matches) return;
    const compact = compactViewport.matches;
    const groups = new Map();

    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting || played.has(target)) continue;
      observer.unobserve(target);
      played.add(target);
      if (target.matches(":focus-within")) continue;

      const type = target.dataset.enter;
      const entrance = entrances[type];
      const stagger = entrance.stagger || 0;
      const group = target.parentElement;
      const position = groups.get(group) || 0;
      const nearReadingArea = boundingClientRect.top < innerHeight * .53;
      const delay = stagger && !nearReadingArea
        ? Math.min(position * (compact ? stagger * .72 : stagger), compact ? 150 : 285)
        : 0;
      if (stagger) groups.set(group, position + 1);

      const animations = animateEntry(target, type, entrance, compact, delay);
      active.set(target, animations);
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => active.delete(target));
    }
  }, { rootMargin: "-64px 0px 0px" });

  function stop() {
    observer.disconnect();
    observer.takeRecords();
    for (const animations of active.values()) {
      for (const animation of animations) animation.cancel();
    }
    active.clear();
  }

  function observe() {
    stop();
    if (reducedMotion.matches || document.hidden) return;
    for (const target of targets) {
      if (!played.has(target)) observer.observe(target);
    }
  }

  document.addEventListener("focusin", ({ target }) => {
    const group = target.closest("[data-enter]");
    if (!group) return;
    played.add(group);
    observer.unobserve(group);
    for (const animation of active.get(group) || []) animation.cancel();
  });
  document.addEventListener("visibilitychange", observe);
  reducedMotion.addEventListener("change", observe);
  addEventListener("pagehide", stop);
  addEventListener("pageshow", event => { if (event.persisted) observe(); });
  observe();
})();
