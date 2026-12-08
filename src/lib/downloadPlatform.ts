/**
 * Best-effort client-side platform detection for download modals.
 *
 * Detection is a *recommendation*, never a gate: every platform option
 * stays visible and selectable so mis-detection never blocks a
 * download. Two signals are used, in order of reliability:
 *
 * 1. `navigator.userAgentData` (Chromium) — high-entropy hints expose
 *    `platform`, `architecture` ("arm" / "x86"), and `bitness`.
 *    Available async via `.getHighEntropyValues()`.
 * 2. `navigator.userAgent` string parsing — works everywhere but only
 *    reveals OS (and on Firefox the arch on macOS). Safari offers no
 *    CPU-arch signal at all, so Intel/Apple-Silicon Macs stay
 *    indistinguishable there; the modal shows both options and the
 *    "Apple Silicon or Intel?" helper resolves it.
 */

import type { DownloadPlatform } from "@/config/downloads";

export type DetectedPlatform = {
  platform: DownloadPlatform;
  /** How the detection reached its conclusion, for the UI hint. */
  source: "userAgentData" | "userAgent";
  /** True when CPU architecture is known (not just the OS). */
  archKnown: boolean;
};

type NavigatorWithUAData = Navigator & {
  userAgentData?: {
    platform?: string;
    getHighEntropyValues?: (hints: string[]) => Promise<{
      architecture?: string;
      bitness?: string;
      platform?: string;
    }>;
  };
};

const isMacUa = (ua: string): boolean => /Mac/i.test(ua);
const isWindowsUa = (ua: string): boolean => /Windows/i.test(ua);

export function detectDownloadPlatform(): DetectedPlatform | null {
  if (typeof navigator === "undefined") return null;

  const nav = navigator as NavigatorWithUAData;

  // Chromium-based browsers: synchronous platform signal.
  const uaDataPlatform = nav.userAgentData?.platform?.toLowerCase() ?? "";
  if (uaDataPlatform.includes("mac")) {
    return { platform: "mac-apple-silicon", source: "userAgentData", archKnown: false };
  }
  if (uaDataPlatform.includes("win")) {
    return { platform: "windows-x64", source: "userAgentData", archKnown: true };
  }

  const ua = navigator.userAgent;
  if (isMacUa(ua)) {
    // Firefox on Apple Silicon reports arm64 in the UA; Safari does not
    // differentiate (and all supported macOS browsers are 64-bit). Default
    // guess is Apple Silicon — most Macs since 2021 — flagged as unconfirmed.
    const archKnown = /arm64/i.test(ua);
    return { platform: "mac-apple-silicon", source: "userAgent", archKnown };
  }
  if (isWindowsUa(ua)) {
    return { platform: "windows-x64", source: "userAgent", archKnown: true };
  }
  return null;
}

/**
 * Async refinement using high-entropy UA-CH hints (Chromium only).
 * Resolves Mac arm vs x86 precisely when the browser supports it;
 * resolves null when it cannot add information.
 */
export async function refinePlatformArch(): Promise<{
  platform: DownloadPlatform;
  archKnown: true;
} | null> {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as NavigatorWithUAData;
  if (!nav.userAgentData?.getHighEntropyValues) return null;
  try {
    const hints = await nav.userAgentData.getHighEntropyValues([
      "architecture",
      "bitness",
    ]);
    const arch = hints.architecture?.toLowerCase() ?? "";
    const platform = nav.userAgentData.platform?.toLowerCase() ?? "";
    if (platform.includes("mac")) {
      if (arch.includes("arm")) return { platform: "mac-apple-silicon", archKnown: true };
      if (arch.includes("x86")) return { platform: "mac-intel", archKnown: true };
    }
    if (platform.includes("win")) {
      // Windows x64 is the only Windows target; bitness confirms it.
      return { platform: "windows-x64", archKnown: true };
  }
  } catch {
    return null;
  }
  return null;
}
