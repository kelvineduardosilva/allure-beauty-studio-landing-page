import { business } from "./config.js";
import { scrollToSection } from "./motion.js";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu]");
const menu = document.querySelector("#menu-mobile");
const booking = document.querySelector("[data-booking-dialog]");
const lightbox = document.querySelector("[data-lightbox]");
const navLinks = [...header.querySelectorAll(".desktop-nav a")];
const navSections = navLinks.map(link => document.querySelector(link.hash));
const mobileNav = matchMedia("(max-width: 1120px)");
const dialogOrigin = new WeakMap();

function openDialog(dialog, origin) {
  dialogOrigin.set(dialog, origin);
  dialog.showModal();
  document.documentElement.classList.add("has-dialog");
}

function closeDialog(dialog, { restoreFocus = true, destination } = {}) {
  if (!dialog.open) return;
  function finish() {
    if (!dialog.open) return;
    dialog.close();
    dialog.classList.remove("is-closing");
    document.documentElement.classList.remove("has-dialog");
    if (dialog === menu) menuButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) dialogOrigin.get(dialog)?.focus({ preventScroll: true });
    if (destination) navigateTo(destination);
  }
  if (dialog === menu && mobileNav.matches && !reducedMotion.matches) {
    if (dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    const animation = dialog.getAnimations().find(item => item.animationName === "menu-out");
    if (animation) {
      animation.finished.then(finish, finish);
      return;
    }
  }
  finish();
}

for (const dialog of [menu, booking, lightbox]) {
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog || event.target.closest("[data-close]")) closeDialog(dialog);
  });
  dialog.addEventListener("touchend", event => {
    const button = event.target.closest("[data-close]");
    if (!button || event.touches.length) return;
    const touch = event.changedTouches[0];
    if (!touch || document.elementFromPoint(touch.clientX, touch.clientY)?.closest("[data-close]") !== button) return;
    if (event.cancelable) event.preventDefault();
    closeDialog(dialog);
  }, { passive: false });
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const controls = [...dialog.querySelectorAll("a[href], button:not([disabled])")];
    const first = controls[0];
    const last = controls.at(-1);
    const edge = event.shiftKey ? first : last;
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  });
}

function navigateTo(hash) {
  const destination = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!destination) return;
  if (location.hash !== hash) history.pushState(null, "", hash);
  if (!destination.hasAttribute("tabindex")) destination.setAttribute("tabindex", "-1");
  destination.focus({ preventScroll: true });
  scrollToSection(destination, reducedMotion.matches);
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (event.defaultPrevented || !link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (menu.contains(link)) closeDialog(menu, { restoreFocus: false, destination: link.hash });
  else navigateTo(link.hash);
});

header.classList.add("has-menu");
menuButton.hidden = false;
document.documentElement.classList.remove("is-app-loading");
menuButton.addEventListener("click", () => {
  openDialog(menu, menuButton);
  menuButton.setAttribute("aria-expanded", "true");
});
mobileNav.addEventListener("change", event => {
  if (event.matches || !menu.open) return;
  closeDialog(menu, { restoreFocus: false });
  navLinks.find(link => link.hasAttribute("aria-current"))?.focus({ preventScroll: true });
});

let headerFrame;
function updateHeader() {
  headerFrame = undefined;
  header.classList.toggle("is-scrolled", scrollY > 12);
  const marker = Math.max(header.offsetHeight + 24, innerHeight * .26);
  const current = navSections.findLastIndex(section => section.getBoundingClientRect().top <= marker);
  navLinks.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
function queueHeaderUpdate() {
  if (headerFrame === undefined) headerFrame = requestAnimationFrame(updateHeader);
}
addEventListener("scroll", queueHeaderUpdate, { passive: true });
addEventListener("resize", queueHeaderUpdate);
addEventListener("pageshow", updateHeader);
updateHeader();

function insertLink(element, label, href) {
  const link = document.createElement("a");
  link.textContent = label;
  link.href = href;
  element.replaceChildren(link);
  element.hidden = false;
  return link;
}

function publicProfile(value) {
  const handle = value.trim().replace(/^@/, "");
  if (/^[a-z0-9_.]+$/i.test(handle)) return `https://www.instagram.com/${handle}/`;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol === "https:" && ["instagram.com", "www.instagram.com"].includes(url.hostname) && url.pathname !== "/") return url.href;
  return null;
}

function applyBusinessSettings() {
  const setText = (selector, value) => {
    document.querySelectorAll(selector).forEach(element => { element.textContent = value; });
  };
  setText("[data-current-year]", new Date().getFullYear());
  setText("[data-business-name]", business.name);
  setText("[data-location]", [business.city, business.state].filter(Boolean).join(", "));
  setText("[data-address]", business.address);
  document.querySelector("[data-address]").hidden = !business.address;
  document.querySelectorAll("[data-demo]").forEach(element => { element.hidden = !business.demo; });
  const hours = business.hours.map(line => {
    const item = document.createElement("li");
    item.textContent = line;
    return item;
  });
  document.querySelector("[data-hours]").replaceChildren(...hours);

  const instagram = publicProfile(business.instagram);
  if (instagram) document.querySelectorAll("[data-instagram]").forEach(element => { insertLink(element, "Instagram", instagram); });
  if (business.email) document.querySelectorAll("[data-email]").forEach(element => { insertLink(element, business.email, `mailto:${business.email}`); });
  if (business.cypherUrl) {
    const credit = document.querySelector("[data-credit]");
    const brand = credit.querySelector("span");
    const link = document.createElement("a");
    link.href = business.cypherUrl;
    link.textContent = brand.textContent;
    brand.replaceWith(link);
  }
}

function configureBookings() {
  const number = business.whatsapp.replace(/[\s()+.-]/g, "");
  const hasNumber = /^[1-9]\d{7,14}$/.test(number);
  document.querySelector("[data-booking-note]").hidden = hasNumber;
  document.querySelectorAll("[data-book]").forEach(link => {
    const service = link.dataset.book;
    if (hasNumber) {
      const message = service
        ? `Olá! Gostaria de saber mais sobre ${service} na ${business.name} e agendar um horário.`
        : `Olá! Gostaria de saber mais sobre os serviços da ${business.name} e agendar um horário.`;
      link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      return;
    }
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      event.preventDefault();
      const selected = booking.querySelector("[data-booking-service]");
      selected.hidden = !service;
      selected.textContent = service ? `Serviço selecionado · ${service}` : "";
      openDialog(booking, link);
    });
  });
}

function enableSwipe(element, step) {
  let origin;
  element.addEventListener("touchstart", event => {
    origin = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  element.addEventListener("touchcancel", () => { origin = undefined; }, { passive: true });
  element.addEventListener("touchend", event => {
    if (!origin) return;
    const end = [...event.changedTouches].find(touch => touch.identifier === origin.identifier);
    if (!end) return;
    const horizontal = end.clientX - origin.clientX;
    const vertical = end.clientY - origin.clientY;
    origin = undefined;
    if (Math.abs(horizontal) > 42 && Math.abs(horizontal) > Math.abs(vertical) * 1.4) {
      if (event.cancelable) event.preventDefault();
      step(horizontal < 0 ? 1 : -1);
    }
  }, { passive: false });
}

function enableArrowKeys(element, step) {
  element.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
}

function setupGallery() {
  const gallery = [...document.querySelectorAll("[data-gallery] .gallery-item")];
  const figure = lightbox.querySelector("[data-lightbox-image]");
  const image = figure.querySelector("img");
  const caption = figure.querySelector("[data-gallery-caption]");
  const count = lightbox.querySelector("[data-gallery-count]");
  let index = 0;
  function show(position) {
    index = (position + gallery.length) % gallery.length;
    const selected = gallery[index];
    image.src = selected.href;
    image.alt = selected.querySelector("img").alt;
    caption.textContent = selected.querySelector("figcaption").textContent.trim();
    count.textContent = `${index + 1} / ${gallery.length}`;
  }
  gallery.forEach((link, position) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(position);
      openDialog(lightbox, link);
    });
  });
  const step = direction => show(index + direction);
  lightbox.querySelectorAll("[data-gallery-step]").forEach(button => {
    button.addEventListener("click", () => step(Number(button.dataset.galleryStep)));
  });
  enableArrowKeys(lightbox, step);
  enableSwipe(figure, step);
}

function setupTestimonials() {
  const carousel = document.querySelector("[data-testimonials]");
  const quotes = carousel.querySelector("[data-quotes]");
  const slides = [...quotes.querySelectorAll("blockquote")];
  const dots = [...carousel.querySelectorAll("[data-quote]")];
  let index = 0;
  function show(position) {
    index = (position + slides.length) % slides.length;
    slides.forEach((slide, number) => {
      slide.classList.toggle("is-current", number === index);
      slide.setAttribute("aria-hidden", String(number !== index));
      dots[number].setAttribute("aria-pressed", String(number === index));
    });
  }
  show(0);
  carousel.classList.add("has-carousel");
  quotes.setAttribute("aria-live", "polite");
  carousel.querySelector("[data-carousel-controls]").hidden = false;
  const step = direction => show(index + direction);
  carousel.querySelectorAll("[data-quote-step]").forEach(button => {
    button.addEventListener("click", () => step(Number(button.dataset.quoteStep)));
  });
  dots.forEach((button, position) => button.addEventListener("click", () => show(position)));
  enableArrowKeys(carousel, step);
  enableSwipe(quotes, step);
}

applyBusinessSettings();
configureBookings();
setupGallery();
setupTestimonials();
