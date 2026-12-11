// Haptics where the platform has them; the caller always pairs these with a visual cue.
// Android WebViews/Chrome: navigator.vibrate. iOS Safari 18+ / WKWebView: toggling a
// native <input type=checkbox switch> plays the system "selection" haptic; there is no
// other web API for it on iOS. Both are best-effort and silent everywhere else.

let iosSwitch: HTMLLabelElement | null = null;
const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
const isIOS = typeof navigator !== "undefined" && /iP(hone|ad|od)/.test(navigator.userAgent + (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent) ? "iPad" : ""));

export function mountHaptics(root: ShadowRoot | HTMLElement) {
  if (!isIOS || canVibrate || iosSwitch) return;
  const label = document.createElement("label");
  label.setAttribute("aria-hidden", "true");
  label.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;clip-path:inset(50%)";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  label.appendChild(input);
  root.appendChild(label);
  iosSwitch = label;
}

let last = 0;
function buzz(ms: number | number[]) {
  const now = performance.now();
  if (now - last < 35) return; // never a continuous buzz
  last = now;
  if (canVibrate) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* not allowed before a user gesture */
    }
  } else iosSwitch?.click();
}

/** One 0.5 °C or 15-minute step. */
export const tick = () => buzz(6);
/** Picked up / armed / snapped into place. */
export const thunk = () => buzz(14);
/** Hit a limit. */
export const bump = () => buzz([10, 40, 10]);
