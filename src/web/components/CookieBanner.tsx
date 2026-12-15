"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const COOKIE = "cookie_consent";
const CHANGED = "cookie-consent-changed";

function hasChoice(): boolean {
  return document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE}=`));
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb);
  return () => window.removeEventListener(CHANGED, cb);
}
function saveChoice(analytics: boolean) {
  const value = JSON.stringify({ necessary: true, analytics, v: 1 });
  document.cookie = `${COOKIE}=${encodeURIComponent(value)}; path=/; max-age=15552000; SameSite=Lax`;
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * First-visit consent dialog. It uses the native <dialog> element opened with showModal(),
 * so the browser traps focus, makes the page behind inert and handles the backdrop.
 * "Accept" and "Reject" have the same visual weight (AEPD guidance).
 */
export default function CookieBanner() {
  const t = useTranslations("cookies");
  // On the server we assume a choice exists so the dialog is not rendered into the HTML.
  const chosen = useSyncExternalStore(subscribe, hasChoice, () => true);
  const [reopened, setReopened] = useState(false);
  const [configuring, setConfiguring] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const open = !chosen || reopened;

  useEffect(() => {
    const show = () => {
      setConfiguring(true);
      setReopened(true);
    };
    window.addEventListener("open-cookie-settings", show);
    return () => window.removeEventListener("open-cookie-settings", show);
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  if (!open) return null;

  const close = (value: boolean) => {
    saveChoice(value);
    ref.current?.close();
    setReopened(false);
    setConfiguring(false);
  };

  return (
    <dialog
      ref={ref}
      className="cookie-dialog"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-text"
      // A first-time visitor must choose. Escape only closes the dialog when it was reopened from the footer.
      onCancel={(e) => {
        if (!reopened) e.preventDefault();
        else setReopened(false);
      }}
    >
      <div className="cookie-card">
        <div className="cookie-icon" aria-hidden="true">🍪</div>
        <h2 id="cookie-title">{t("bannerTitle")}</h2>
        <p id="cookie-text">
          {t("bannerText")} <Link href="/cookies" onClick={() => ref.current?.close()}>{t("more")}</Link>
        </p>
        {configuring && (
          <fieldset>
            <legend>{t("configure")}</legend>
            <div className="choice">
              <input type="checkbox" id="ck-nec" checked disabled />
              <label htmlFor="ck-nec">{t("necessary")}</label>
            </div>
            <div className="choice">
              <input
                type="checkbox"
                id="ck-an"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              <label htmlFor="ck-an">{t("analytics")}</label>
            </div>
          </fieldset>
        )}
        <div className="cookie-actions">
          <button type="button" className="btn" onClick={() => close(true)}>{t("accept")}</button>
          <button type="button" className="btn" onClick={() => close(false)}>{t("reject")}</button>
          {configuring ? (
            <button type="button" className="btn secondary" onClick={() => close(analytics)}>{t("save")}</button>
          ) : (
            <button type="button" className="btn secondary" onClick={() => setConfiguring(true)}>{t("configure")}</button>
          )}
        </div>
      </div>
    </dialog>
  );
}
