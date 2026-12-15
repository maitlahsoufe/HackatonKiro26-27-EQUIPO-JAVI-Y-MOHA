"use client";

export default function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="link-button"
      onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}
    >
      {label}
    </button>
  );
}
