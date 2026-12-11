// Haptics where the platform has them; the caller always pairs them with a visual cue.
// Android/Chromium: navigator.vibrate. iOS 18+ WebKit has no vibrate, but toggling an
// <input type=checkbox switch> plays the system "selection" haptic; we click a hidden one.

export type Haptic = "step" | "grab" | "bound" | "drop";

let iosSwitch: HTMLLabelElement | null = null;
let lastAt = 0;
export const hapticLog: { kind: Haptic; t: number }[] = [];

export function mountHaptics(root: ShadowRoot | HTMLElement) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) return;
  const label = document.createElement("label");
  label.setAttribute("aria-hidden", "true");
  label.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;left:-9px;top:0";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  label.appendChild(input);
  root.appendChild(label);
  iosSwitch = label;
}

export function haptic(kind: Haptic) {
  const now = performance.now();
  hapticLog.push({ kind, t: now });
  if (hapticLog.length > 500) hapticLog.shift();
  if (now - lastAt < 35 && kind === "step") return; // never buzz faster than the finger can feel
  lastAt = now;
  const nav = navigator as Navigator & { vibrate?: (p: number | number[]) => boolean };
  if (nav.vibrate) {
    try {
      nav.vibrate(kind === "bound" ? [14, 40, 14] : kind === "grab" ? 12 : kind === "drop" ? 8 : 5);
    } catch {
      /* ignored: some WebViews throw without user activation */
    }
  } else if (iosSwitch) {
    iosSwitch.click();
  }
}
