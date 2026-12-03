const motionAllowed = "(prefers-reduced-motion: no-preference)";
const mobileHero = "(max-width: 700px)";
const smoothWheel = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const fullFrame = "inset(0% 0% 0% 0%)";
const shutTop = "inset(0% 0% 100% 0%)";
const shutBottom = "inset(100% 0% 0% 0%)";
let smoothScroller;

function introduceFilm(gsap, timeline, hero, film, mobile) {
  const copy = hero.querySelector(".hero-inner");
  const photo = hero.querySelector(".hero-picture img");
  gsap.set(film, { clipPath: mobile ? "inset(43% 0% 57% 0%)" : "inset(46% 0% 54% 0%)" });
  timeline
    .to(photo, { scale: 1.027, yPercent: -.45, duration: .26, ease: "sine.inOut" }, .001)
    .to(copy, { autoAlpha: 0, y: -9, duration: .15, ease: "sine.in" }, .015)
    .to(film, { clipPath: fullFrame, duration: .181, ease: "sine.inOut" }, .078);
}

function desktopFilm(gsap, timeline, film) {
  const [left, right] = film.querySelectorAll(".film-sheet");
  const gaze = film.querySelector(".film-gaze");
  const care = film.querySelector(".film-care");
  const panels = [...film.querySelectorAll(".film-movement")];
  const hair = panels.map(panel => panel.firstElementChild);
  gsap.set(left, { clipPath: "polygon(0% 0%, 54% 0%, 47% 100%, 0% 100%)" });
  gsap.set(right, { clipPath: "polygon(53% 0%, 100% 0%, 100% 100%, 46% 100%)" });
  gsap.set(gaze, { clipPath: "inset(34% 7% 47% 5%)" });
  gsap.set(gaze.firstElementChild, { scale: 1.08, xPercent: -1.5, yPercent: -1.4 });
  gsap.set(panels, { clipPath: index => [
    "inset(0% 100% 0% 0%)", "inset(0% 46% 0% 54%)", "inset(0% 0% 0% 100%)",
  ][index] });
  gsap.set(hair, { scale: 1.055, xPercent: index => [2, -2, -1.6][index] });
  gsap.set(care, { clipPath: "ellipse(0% 0% at 58% 48%)" });
  gsap.set(care.firstElementChild, { scale: 1.015, transformOrigin: "64% 40%" });

  timeline
    .addLabel("olhar", .10)
    .to(gaze, { clipPath: "inset(6% 0% 9% 0%)", duration: .24, ease: "sine.inOut" }, "olhar")
    .to(gaze.firstElementChild, { scale: 1.02, xPercent: 0, yPercent: 0, duration: .28, ease: "sine.out" }, "olhar")
    .addLabel("cabelo", .34)
    .to(panels[1], { clipPath: "inset(0% 30% 0% 25%)", duration: .215 }, "cabelo")
    .to(panels[0], { clipPath: "inset(0% 74.8% 0% 0%)", duration: .202 }, "cabelo+=.025")
    .to(panels[2], { clipPath: "inset(0% 0% 0% 69.8%)", duration: .205 }, "cabelo+=.045")
    .to(hair, { xPercent: 0, scale: 1, duration: .2, stagger: .023, ease: "sine.out" }, "cabelo")
    .to(gaze, { clipPath: "inset(26% 0% 30% 0%)", duration: .21 }, "cabelo+=.035")
    .addLabel("cuidado", .59)
    .to(care, { clipPath: "ellipse(95% 90% at 58% 48%)", duration: .23 }, "cuidado")
    .to(care.firstElementChild, { scale: 1.047, duration: .31, ease: "sine.out" }, "cuidado")
    .set([gaze, ...panels], { visibility: "hidden" }, .83)
    .to(care.firstElementChild, { yPercent: -1.1, duration: .15, ease: "none" }, .85);
}

function mobileFilm(gsap, timeline, film) {
  const [top, bottom] = film.querySelectorAll(".film-sheet");
  const gaze = film.querySelector(".film-gaze");
  const [upper, lower] = film.querySelectorAll(".film-movement");
  const photos = [upper.firstElementChild, lower.firstElementChild];
  gsap.set(top, { clipPath: "inset(0% 0% 48% 0%)" });
  gsap.set(bottom, { clipPath: "inset(49% 0% 0% 0%)" });
  gsap.set(gaze, { clipPath: "inset(31% 0% 53% 0%)" });
  gsap.set(gaze.firstElementChild, { scale: 1.095, yPercent: -1.65, transformOrigin: "53% 38%" });
  gsap.set(upper, { clipPath: shutTop });
  gsap.set(lower, { clipPath: shutBottom });
  gsap.set(photos, { scale: 1.065, yPercent: index => index ? -2 : 2 });

  timeline
    .addLabel("olhar", .10)
    .to(gaze, { clipPath: "inset(0% 0% 11% 0%)", duration: .31, ease: "sine.inOut" }, "olhar")
    .to(gaze.firstElementChild, { scale: 1.015, yPercent: 0, duration: .33, ease: "sine.out" }, "olhar")
    .addLabel("cuidado", .46)
    .to(upper, { clipPath: "inset(0% 0% 55% 0%)", duration: .252 }, "cuidado")
    .to(lower, { clipPath: "inset(44.8% 0% 0% 0%)", duration: .27 }, "cuidado+=.075")
    .to(photos, { scale: 1, yPercent: 0, stagger: .04, duration: .31, ease: "sine.out" }, "cuidado")
    .to(gaze, { clipPath: "inset(33% 0% 44% 0%)", duration: .25 }, "cuidado+=.08")
    .set(gaze, { visibility: "hidden" }, .82)
    .to(photos, { yPercent: -1, scale: 1.028, duration: .17, ease: "none" }, .83);
}

function setupHeroCinema(gsap, ScrollTrigger) {
  const sequence = document.querySelector(".hero-sequence");
  const hero = sequence.querySelector(".hero");
  const pin = sequence.querySelector(".hero-pin");
  const copy = hero.querySelector(".hero-inner");
  const media = gsap.matchMedia();
  const root = document.documentElement;
  const navigation = performance.getEntriesByType("navigation")[0]?.type;
  const restoring = ["reload", "back_forward"].includes(navigation);
  let savedPlace = restoring ? history.state?.allureCinema : undefined;
  let anchorFrame;

  function pauseScrollAnchoring() {
    root.classList.add("is-updating-cinema");
    cancelAnimationFrame(anchorFrame);
    anchorFrame = requestAnimationFrame(() => {
      anchorFrame = requestAnimationFrame(() => root.classList.remove("is-updating-cinema"));
    });
  }

  media.add({ motion: motionAllowed, mobile: mobileHero }, ({ conditions }) => {
    if (!conditions.motion || navigator.connection?.saveData) {
      savedPlace = undefined;
      return;
    }
    const mobile = conditions.mobile;
    const template = hero.querySelector(`[data-hero-film="${mobile ? "mobile" : "desktop"}"]`);
    const film = template.content.firstElementChild.cloneNode(true);
    const controller = new AbortController();
    const { signal } = controller;
    let ready = false;
    let context;
    let trigger;
    let overlap = 0;
    let progress = 0;
    let cut = 0;
    let savedAt = -Infinity;
    let historyFrame;

    hero.append(film);
    function launch() {
      const atHome = !location.hash || location.hash === "#inicio";
      const resume = savedPlace || (restoring && atHome && scrollY > 0.5 ? { position: scrollY } : undefined);
      if (!ready || context || signal.aborted || (!resume && scrollY > 0.5)) return;
      controller.abort();
      savedPlace = undefined;
      pauseScrollAnchoring();
      sequence.classList.add("has-cinematic");
      context = gsap.context(() => {
        const timeline = gsap.timeline({ id: "allure-film", paused: true, defaults: { ease: "sine.inOut" } });
        introduceFilm(gsap, timeline, hero, film, mobile);
        if (mobile) mobileFilm(gsap, timeline, film);
        else desktopFilm(gsap, timeline, film);
        trigger = ScrollTrigger.create({
          id: "allure-hero-scroll",
          trigger: sequence,
          pin,
          start: "top top",
          end: () => "+=" + Math.round(hero.offsetHeight * (mobile ? 1.56 : 2.02)),
          animation: timeline,
          scrub: true,
          refreshPriority: 2,
          onRefreshInit: () => { overlap = Math.abs(parseFloat(getComputedStyle(sequence).marginBottom)); },
          onRefresh: syncFrame,
          onUpdate: syncFrame,
        });
      }, hero);
      ScrollTrigger.refresh();
      if (resume) moveToPlace(resume);
    }

    function moveToPlace(place) {
      const y = place.position ?? (place.after !== undefined
        ? trigger.end + place.after
        : trigger.start + (trigger.end - trigger.start) * place.progress);
      if (smoothScroller) smoothScroller.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ScrollTrigger.update();
    }

    function restoreHistory(event) {
      cancelAnimationFrame(historyFrame);
      historyFrame = undefined;
      const place = event.state?.allureCinema;
      if (!trigger || (!place && location.hash !== "#inicio")) return;
      historyFrame = requestAnimationFrame(() => {
        historyFrame = undefined;
        pauseScrollAnchoring();
        moveToPlace(place || { progress: 0 });
      });
    }

    function syncFrame(self) {
      progress = self.progress;
      const covered = progress >= .164;
      if (copy.inert !== covered) copy.inert = covered;
      // The mask and the section below travel by the same distance during the release.
      const nextCut = Math.max(0, overlap - (self.end - self.start) * (1 - progress));
      if (cut !== nextCut) {
        cut = nextCut;
        hero.style.clipPath = cut ? `inset(0px 0px ${cut}px 0px)` : "";
      }
      if (trigger && ((progress < .001 && history.state?.allureCinema) ||
          (self.isActive && performance.now() - savedAt > 440))) rememberPlace();
    }

    function currentPlace() {
      if (!trigger || progress < .001) return undefined;
      if (progress < 1) return { progress };
      return { after: Math.max(0, scrollY - trigger.end) };
    }

    function rememberPlace() {
      if (historyFrame !== undefined) return;
      const { allureCinema, ...state } = history.state || {};
      const place = currentPlace();
      if (place?.progress === allureCinema?.progress && place?.after === allureCinema?.after) return;
      savedAt = performance.now();
      if (place) history.replaceState({ ...state, allureCinema: place }, "");
      else if (allureCinema) history.replaceState(state, "");
    }

    window.addEventListener("scroll", launch, { passive: true, signal });
    window.addEventListener("pagehide", rememberPlace);
    window.addEventListener("popstate", restoreHistory);
    ScrollTrigger.addEventListener("scrollEnd", rememberPlace);
    Promise.all([...film.querySelectorAll("img")].map(photo => photo.decode())).then(() => {
      ready = true;
      if (!location.hash || location.hash === "#inicio" || savedPlace) launch();
    }).catch(() => {
      controller.abort();
      film.remove();
    });

    return () => {
      savedPlace = currentPlace();
      controller.abort();
      window.removeEventListener("pagehide", rememberPlace);
      window.removeEventListener("popstate", restoreHistory);
      cancelAnimationFrame(historyFrame);
      ScrollTrigger.removeEventListener("scrollEnd", rememberPlace);
      if (context) pauseScrollAnchoring();
      context?.revert();
      film.remove();
      sequence.classList.remove("has-cinematic");
      hero.style.removeProperty("clip-path");
      copy.inert = false;
    };
  });
}

function setupSmoothScroll(gsap, ScrollTrigger) {
  if (!window.Lenis) return;
  const media = gsap.matchMedia();
  media.add(`${motionAllowed} and ${smoothWheel}`, () => {
    const lenis = new window.Lenis({ autoRaf: false, smoothWheel: true, syncTouch: false, lerp: .115 });
    const tick = time => lenis.raf(time * 1000);
    const root = document.documentElement;
    const syncLock = () => {
      if (root.classList.contains("has-dialog")) lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(syncLock);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    smoothScroller = lenis;
    syncLock();
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      smoothScroller = undefined;
      lenis.destroy();
    };
  });
}

export function scrollToSection(destination, immediate = false) {
  const target = destination.closest(".hero-sequence") || destination;
  if (smoothScroller) {
    if (smoothScroller.isStopped && !document.documentElement.classList.contains("has-dialog")) smoothScroller.start();
    smoothScroller.scrollTo(target, { immediate });
  } else {
    target.scrollIntoView({ behavior: immediate ? "instant" : "smooth" });
  }
}

export function setupMotion() {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  setupSmoothScroll(gsap, ScrollTrigger);
  setupHeroCinema(gsap, ScrollTrigger);
  window.addEventListener("pageshow", event => { if (event.persisted) ScrollTrigger.refresh(); });
  document.fonts.ready.then(() => {
    ScrollTrigger.refresh(true);
  });
}
