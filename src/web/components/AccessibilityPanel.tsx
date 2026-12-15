"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const STORAGE_KEY = "fpk-a11y";
const MODES = ["epilepsy", "adhd", "easy", "contrast", "large"] as const;
type Mode = (typeof MODES)[number];
type Prefs = Partial<Record<Mode, boolean>>;

function apply(prefs: Prefs) {
  const root = document.documentElement;
  for (const m of MODES) {
    if (prefs[m]) root.setAttribute(`data-${m}`, "");
    else root.removeAttribute(`data-${m}`);
  }
}

function readPrefs(): Prefs {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Prefs;
  } catch {
    return {};
  }
}

/** Splits text in sentence-sized chunks: some browsers cut long utterances after a few seconds. */
function chunks(text: string): string[] {
  return (text.match(/[^.!?\n]+[.!?\n]*/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
}

/**
 * Accessibility preferences panel. Modes are stored only in this browser (localStorage) and applied as
 * data-attributes on <html>; the styles live in globals.css.
 */
export default function AccessibilityPanel() {
  const t = useTranslations("a11y");
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({});
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reads browser-only state after hydration so the server and the first client render match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(readPrefs());
    setCanSpeak("speechSynthesis" in window);
  }, []);

  const update = useCallback((next: Prefs) => {
    setPrefs(next);
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable (private mode): the mode still applies to this page */
    }
  }, []);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const read = () => {
    stop();
    const main = document.getElementById("main");
    const parts = chunks(main?.innerText ?? "");
    if (parts.length === 0) return;
    setSpeaking(true);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = document.documentElement.lang || "es";
      u.rate = prefs.easy ? 0.85 : 1;
      if (i === parts.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    });
  };

  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>("input,button")?.focus();
  }, [open]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div className="a11y" onKeyDown={(e) => e.key === "Escape" && open && close()}>
      <button
        ref={button}
        type="button"
        className="a11y-toggle"
        aria-expanded={open}
        aria-controls="a11y-panel"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
          <circle cx="12" cy="4.5" r="2.2" />
          <path d="M5 8.2l7 1.3 7-1.3.5 1.9-5.5 1.2v3.2l2.1 6-1.9.7L12 16l-2.2 5.2-1.9-.7 2.1-6v-3.2L4.5 10.1z" />
        </svg>
        <span>{t("button")}</span>
      </button>
      {open && (
        <div id="a11y-panel" ref={panel} className="a11y-panel" role="group" aria-labelledby="a11y-title">
          <h2 id="a11y-title">{t("title")}</h2>
          <p className="small">{t("intro")}</p>
          <ul className="a11y-modes">
            {MODES.map((m) => (
              <li key={m}>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={!!prefs[m]}
                    onChange={(e) => update({ ...prefs, [m]: e.target.checked })}
                    aria-describedby={`a11y-${m}-d`}
                  />
                  <span className="switch-text">
                    <strong>{t(`modes.${m}.name`)}</strong>
                    <span id={`a11y-${m}-d`} className="small">{t(`modes.${m}.help`)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="a11y-actions">
            {canSpeak && (
              <button type="button" className="btn" onClick={speaking ? stop : read}>
                {speaking ? t("stopReading") : t("readAloud")}
              </button>
            )}
            <button type="button" className="btn secondary" onClick={() => update({})}>{t("reset")}</button>
            <button type="button" className="btn secondary" onClick={close}>{t("close")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
