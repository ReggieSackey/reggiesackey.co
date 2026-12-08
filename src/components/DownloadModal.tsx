"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DOWNLOAD_APPS,
  PLATFORM_LABELS,
  type DownloadApp,
  type DownloadPlatform,
} from "@/config/downloads";
import {
  detectDownloadPlatform,
  refinePlatformArch,
} from "@/lib/downloadPlatform";

type Props = {
  app: DownloadApp;
  onClose: () => void;
};

/**
 * Accessible download dialog. Renders in a portal above the whole app
 * (the portfolio card clips its children, so an in-card dialog would be
 * cut off). Platform detection pre-selects an option but every platform
 * stays selectable — detection is a hint, never a gate.
 *
 * Keyboard: Escape closes, Tab cycles within the dialog (focus trap).
 * Focus returns to the opener on close. Scroll locks while open.
 */
export function DownloadModal({ app, onClose }: Props) {
  // The modal only mounts after a client-side click, so navigator access
  // in lazy initializers is safe (never during SSR).
  const [detection, setDetection] = useState<{
    platform: DownloadPlatform;
    archKnown: boolean;
  } | null>(() => {
    const detected = detectDownloadPlatform();
    return detected
      ? { platform: detected.platform, archKnown: detected.archKnown }
      : null;
  });
  const [selected, setSelected] = useState<DownloadPlatform | null>(() => {
    // A single-platform app auto-selects its only option — the choice
    // is only meaningful (and explained by the mismatch note) when the
    // visitor's platform differs.
    if (app.assets.length === 1) return app.assets[0].platform;
    const detected = detectDownloadPlatform();
    return detected && app.assets.some((a) => a.platform === detected.platform)
      ? detected.platform
      : null;
  });
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Chromium refinement: resolve Mac arm vs x86 precisely (async external
  // signal — not synchronous state derivation).
  useEffect(() => {
    let cancelled = false;
    void refinePlatformArch().then((refined) => {
      if (cancelled || !refined) return;
      setDetection({ platform: refined.platform, archKnown: true });
      if (app.assets.some((a) => a.platform === refined.platform)) {
        setSelected(refined.platform);
      }
    });
    return () => {
      cancelled = true;
    };
    // Refinement runs once per open; `app` is a stable config object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const platformMismatch =
    detection != null &&
    !app.assets.some((a) => a.platform === detection.platform);

  // Scroll lock while open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );

  const restoreFocus = useCallback(() => {
    previouslyFocused.current?.focus({ preventScroll: true });
  }, []);

  const handleClose = useCallback(() => {
    restoreFocus();
    onClose();
  }, [onClose, restoreFocus]);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return restoreFocus;
  }, [restoreFocus]);

  const selectedAsset = useMemo(
    () => app.assets.find((a) => a.platform === selected) ?? null,
    [app, selected],
  );

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="download-modal-overlay"
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-label="Close download dialog"
        className="download-modal-backdrop"
        onClick={handleClose}
        tabIndex={-1}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-modal-title"
        className="download-modal"
      >
        <div className="download-modal-head">
          <div>
            <p className="download-modal-kicker">Download</p>
            <h2 id="download-modal-title" className="download-modal-title">
              {app.name} <span className="download-modal-version">v{app.version}</span>
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="download-modal-close"
            onClick={handleClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p className="download-modal-tagline">{app.tagline}</p>

        <fieldset className="download-platform-group">
          <legend className="download-platform-legend">
            Choose your platform
            {detection && detection.archKnown
              ? ` — detected ${PLATFORM_LABELS[detection.platform]}`
              : detection && detection.platform.startsWith("mac")
                ? " — we think you're on a Mac"
                : ""}
          </legend>
          {platformMismatch && app.availabilityNote ? (
            <p className="download-platform-mismatch" role="status">
              {app.availabilityNote}
            </p>
          ) : null}
          <div className="download-platform-options" role="radiogroup" aria-labelledby="download-modal-title">
            {app.assets.map((asset) => {
              const isSelected = selected === asset.platform;
              const isDetected =
                detection?.platform === asset.platform && detection.archKnown;
              const isBestGuess =
                detection?.platform === asset.platform && !detection.archKnown;
              return (
                <button
                  key={asset.platform}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className="download-platform-option"
                  data-selected={isSelected || undefined}
                  onClick={() => setSelected(asset.platform)}
                >
                  <span className="download-platform-radio" aria-hidden="true" />
                  <span className="download-platform-copy">
                    <span className="download-platform-label">
                      {PLATFORM_LABELS[asset.platform]}
                      {isDetected ? (
                        <em className="download-platform-flag">Detected</em>
                      ) : isBestGuess ? (
                        <em className="download-platform-flag">Best guess</em>
                      ) : null}
                    </span>
                    <span className="download-platform-meta">
                      {asset.format} · {asset.size}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {detection && !detection.archKnown && detection.platform.startsWith("mac") && app.assets.some((a) => a.platform.startsWith("mac")) ? (
            <p className="download-platform-hint">
              {"Apple Silicon (M1/M2/M3/M4) or Intel? Check → About This Mac. If it says “Chip”, it's Apple Silicon."}
            </p>
          ) : null}
        </fieldset>

        {selectedAsset ? (
          <a
            className="download-cta"
            href={selectedAsset.url}
            download
          >
            Download for {PLATFORM_LABELS[selectedAsset.platform]}
          </a>
        ) : (
          <p className="download-cta-unavailable">
            Select a platform above to continue.
          </p>
        )}

        <div className="download-modal-foot">
          <a
            href={app.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Source &amp; releases on GitHub ↗
          </a>
          <span>
            {app.formats.join(" + ")} · Free
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Downloads index grid content. Rendered inside the expanded left
 * panel; opens the modal for the clicked app.
 */
export function DownloadsIndex({ onOpen }: { onOpen: (app: DownloadApp) => void }) {
  return (
    <div className="download-grid">
      {DOWNLOAD_APPS.map((app) => (
        <button
          key={app.slug}
          type="button"
          className="download-card"
          onClick={() => onOpen(app)}
        >
          <span className="download-card-top">
            <h2>{app.name}</h2>
            <span className="download-card-version">v{app.version}</span>
          </span>
          <span className="download-card-tagline">{app.tagline}</span>
          <p className="download-card-desc">{app.description}</p>
          <span className="download-card-platforms">
            {app.assets.map((a) => PLATFORM_LABELS[a.platform]).join(" · ")}
          </span>
          <span className="download-card-cta" aria-hidden="true">
            Download ↓
          </span>
        </button>
      ))}
    </div>
  );
}
