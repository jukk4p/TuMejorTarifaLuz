"use client";

declare global {
    interface Window {
        openCookieSettings?: () => void;
    }
}

export default function CookieSettingsButton() {
    return (
        <button
            type="button"
            onClick={() => window.openCookieSettings?.()}
            className="text-primary font-bold hover:underline"
        >
            Abrir ajustes de cookies
        </button>
    );
}
