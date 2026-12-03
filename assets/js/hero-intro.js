(() => {
  const root = document.documentElement;
  const pending = "is-hero-intro-pending";
  if (!root.classList.contains(pending)) return;

  const hero = document.querySelector(".hero");
  const picture = hero.querySelector(".hero-picture");
  const copy = hero.querySelector(".hero-inner");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  const ease = "cubic-bezier(.22, .61, .36, 1)";
  const navigation = performance.getEntriesByType("navigation")[0]?.type;
  let restoredProgress = navigation === "reload" || navigation === "back_forward"
    ? history.state?.allureCinema?.progress : undefined;
  let originScroll = scrollY;
  let started = false;
  let handingOff = false;
  const animations = [];

  function stop() {
    root.classList.remove(pending);
    controller.abort();
    for (const animation of animations) animation.cancel();
  }

  function play() {
    if (started || signal.aborted) return;
    if (!root.classList.contains(pending) || motion.matches || document.hidden ||
        hero.getBoundingClientRect().bottom <= 0 || copy.inert) {
      stop();
      return;
    }
    started = true;

    const title = hero.querySelector("h1");
    const lines = matchMedia("(max-width: 345px)").matches ? [title] : [...title.querySelectorAll(".hero-line")];
    const buttons = [...hero.querySelectorAll(".hero-actions > a")];
    const beats = [
      [hero.querySelector(".hero-copy > .eyebrow"), 135, 750],
      ...lines.map((line, index) => [line, 260 + index * 125, 940]),
      [hero.querySelector(".hero-description"), 550, 830],
      ...buttons.map((button, index) => [button, 685 + index * 95, 780]),
      [hero.querySelector(".hero-scroll"), 865, 720],
    ];
    const options = { easing: ease, fill: "backwards" };
    const photoStyle = getComputedStyle(picture);
    // The scroll sequence animates the image inside this picture and the parent of the copy.
    animations.push(picture.animate([
      { opacity: photoStyle.opacity, scale: photoStyle.scale, transformOrigin: photoStyle.transformOrigin },
      { opacity: 1, scale: 1, transformOrigin: photoStyle.transformOrigin },
    ], { ...options, duration: 1550 }));

    for (const [element, delay, duration] of beats) {
      const style = getComputedStyle(element);
      animations.push(element.animate([
        { opacity: style.opacity, translate: style.translate },
        { opacity: 1, translate: "0 0" },
      ], { ...options, delay, duration }));
    }

    root.classList.remove(pending);
    if (handingOff) for (const animation of animations) animation.updatePlaybackRate(10);
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => controller.abort());
  }

  function handoff() {
    if (handingOff) return;
    handingOff = true;
    if (!started) play();
    else for (const animation of animations) animation.updatePlaybackRate(10);
  }

  addEventListener("scroll", () => {
    if (restoredProgress !== undefined) {
      // Let the existing scroll sequence complete its own position restoration.
      const progress = window.ScrollTrigger?.getById("allure-hero-scroll")?.progress;
      if (progress === undefined || Math.abs(progress - restoredProgress) < .002) {
        if (progress !== undefined) restoredProgress = undefined;
        originScroll = scrollY;
        return;
      }
      restoredProgress = undefined;
    }
    if (Math.abs(scrollY - originScroll) > 3) handoff();
  }, { passive: true, signal });
  addEventListener("wheel", event => {
    if (event.deltaY > 0 && !event.ctrlKey) handoff();
  }, { passive: true, signal });
  hero.addEventListener("focusin", handoff, { signal });
  motion.addEventListener("change", event => { if (event.matches) stop(); }, { signal });
  addEventListener("pagehide", stop, { once: true, signal });

  picture.querySelector("img").decode().then(play, play);
  // A slow photograph can never postpone the arrival of the copy and controls.
  setTimeout(play, 180);
})();
