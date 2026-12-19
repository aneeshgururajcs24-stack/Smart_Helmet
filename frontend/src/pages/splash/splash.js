import { icon, brandMark } from "../../components/icons.js";
import { prefs } from "../../services/storage/preferences.js";
import { setState } from "../../app/state.js";
import { go } from "../../app/router.js";

const SLIDES = [
  { icon: "bluetooth", title: "Your helmet, connected", text: "Pair your Smart Helmet over Bluetooth Low Energy to see live sensor status, battery and wearing detection on your phone." },
  { icon: "shield", title: "Help when you need it", text: "If the helmet suspects an impact you get a countdown to cancel. If you can't, your emergency contacts are alerted. This needs your phone to be on and have a network connection." },
  { icon: "pin", title: "You stay in control", text: "We only ask for Bluetooth, location and notification access when a feature needs it, and we explain why first." },
];
let index = 0;

export default {
  title: "Welcome",
  layout: "bare",
  guestOnly: true,
  render() {
    const s = SLIDES[index];
    const last = index === SLIDES.length - 1;
    return `
    <section class="splash">
      <div class="splash-brand">${brandMark(44)}<span>smart<b>helmet</b></span></div>
      <div class="splash-art"><div class="glow"></div><div class="art-circle">${icon(s.icon, { size: 72 })}</div></div>
      <div class="splash-copy"><h1>${s.title}</h1><p>${s.text}</p></div>
      <div class="dots" role="tablist" aria-label="Onboarding progress">${SLIDES.map((_, i) => `<i class="${i === index ? "on" : ""}"></i>`).join("")}</div>
      <div class="splash-actions">
        <button class="btn btn-primary btn-block btn-xl" data-act="${last ? "start" : "next"}" type="button">${last ? "Get started" : "Next"}</button>
        ${last ? "" : '<button class="btn btn-ghost btn-block" data-act="start" type="button">Skip</button>'}
      </div>
    </section>`;
  },
  mount(root, ctx) {
    index = 0;
    root.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "next") { index += 1; ctx.refresh(); }
      if (act === "start") {
        prefs.set("onboarded", true);
        setState({ onboarded: true });
        go("/login");
      }
    });
  },
};
