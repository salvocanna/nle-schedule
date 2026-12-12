// Bits shared by the card and the lazily loaded editor.
import { DAY_SECONDS, entryTemp, type Period } from "./model.ts";

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
}

export interface Hass {
  states: Record<string, HassEntity>;
  user?: { is_admin?: boolean };
  config?: { time_zone?: string };
  locale?: { language?: string };
  callWS<T = any>(msg: Record<string, unknown>): Promise<T>;
}

export interface CardConfig {
  type: string;
  entity: string;
  climate_entity?: string;
  title?: string;
}

/** Pastel temperature scale (blue → amber → red); dark text stays readable on it in light and dark themes. */
export function tempColor(t: number | undefined): string {
  if (t === undefined) return "var(--disabled-color, #bbb)";
  // 17° and below: cool blue; 23° and above: warm red. Spread wide so a half-degree is visible.
  const r = Math.min(1, Math.max(0, (t - 17) / 6));
  const hue = 215 - r * 205;
  return `hsl(${hue.toFixed(0)} ${(62 + r * 18).toFixed(0)}% ${(76 - r * 8).toFixed(0)}%)`;
}

export const periodTemp = (p: Period) => entryTemp(p.entry);

/** Periods clipped to day `i` (0-based within the view), with offsets relative to that day. */
export function dayPeriods(all: Period[], i: number): Period[] {
  const s = i * DAY_SECONDS, e = s + DAY_SECONDS;
  return all
    .filter((p) => p.end > s && p.start < e)
    .map((p) => ({ ...p, start: Math.max(p.start, s) - s, end: Math.min(p.end, e) - s }));
}

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One polite live region per shadow root. */
export function announce(root: ShadowRoot | null, text: string) {
  const el = root?.querySelector<HTMLElement>("[data-live]");
  if (!el) return;
  el.textContent = "";
  requestAnimationFrame(() => (el.textContent = text));
}

/** Base CSS for the editor's shadow root (injected as a <style>). */
export const baseStyles = `
  :host {
    --nle-radius: var(--ha-card-border-radius, 12px);
    --nle-gap: 8px;
    --nle-muted: var(--secondary-text-color, #666);
    --nle-line: var(--divider-color, rgba(127, 127, 127, 0.25));
    --nle-accent: var(--primary-color, #03a9f4);
    --nle-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    color: var(--primary-text-color, #1a1a1a);
    font-family: var(--paper-font-body1_-_font-family, inherit);
  }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap; border: 0;
  }
  button {
    font: inherit; color: inherit; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .btn {
    min-height: 44px; min-width: 44px; padding: 0 14px; border-radius: 22px;
    border: 1px solid var(--nle-line); background: transparent;
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    transition: background-color 150ms, transform 150ms var(--nle-ease);
  }
  .btn:hover { background: color-mix(in srgb, var(--nle-accent) 10%, transparent); }
  .btn:active { transform: scale(0.96); }
  .btn:disabled { opacity: 0.4; cursor: default; transform: none; }
  .btn.primary { background: var(--nle-accent); color: var(--text-primary-color, #fff); border-color: transparent; }
  .btn.icon { padding: 0; width: 44px; }
  :focus-visible { outline: 2px solid var(--nle-accent); outline-offset: 2px; }
  .num { font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition-duration: 0ms !important; animation-duration: 0ms !important; animation-iteration-count: 1 !important; }
  }
`;
