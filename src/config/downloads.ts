/**
 * Static download catalog.
 *
 * Binaries live on GitHub Releases (CDN-backed, free). Asset URLs use
 * the `releases/latest/download/<asset>` redirect so the site never
 * needs a version-bump deploy — publishing a new release updates the
 * link automatically. `version` below is display-only; bump it in the
 * same PR as a release for accuracy.
 *
 * Platform notes:
 * - macOS Apple Silicon (arm64) and Intel (x86_64) are separate builds
 *   for VST3/AU plugins. Windows is x64 only — 32-bit plugin builds are
 *   dead (no DAW support) and ARM Windows is not targeted.
 */

export type DownloadPlatform =
  | "mac-apple-silicon"
  | "mac-intel"
  | "windows-x64";

export type DownloadAsset = {
  platform: DownloadPlatform;
  /** GitHub Releases asset URL (latest redirect). */
  url: string;
  /** Approximate download size, display-only. */
  size: string;
  /** e.g. ".vst3 bundle zipped" */
  format: string;
};

export type DownloadApp = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  version: string;
  formats: string[];
  sourceUrl: string;
  assets: DownloadAsset[];
  /** Shown to visitors whose platform has no build yet. */
  availabilityNote?: string;
};

export const DOWNLOAD_APPS: DownloadApp[] = [
  {
    slug: "euphonia",
    name: "Euphonia",
    tagline: "Real-time automatic harmony plugin",
    description:
      "Sings along with you — up to four pitch-shifted harmony voices that follow your notes and your music theory settings. Scale, chord, and MIDI-driven harmony with voice leading and humanization.",
    version: "1.0.0",
    formats: ["VST3", "AU"],
    sourceUrl: "https://github.com/ReggieSackey/euphonia",
    availabilityNote:
      "Windows and Intel Mac builds are on the roadmap — watch the GitHub repo for releases.",
    assets: [
      {
        platform: "mac-apple-silicon",
        url: "https://github.com/ReggieSackey/euphonia/releases/latest/download/Euphonia-macOS-AppleSilicon.zip",
        size: "~6 MB",
        format: "VST3 + AU, arm64",
      },
    ],
  },
  {
    slug: "thumper",
    name: "Thumper",
    tagline: "Kick drum enhancer plugin",
    description:
      "A compact, hardware-inspired tool for shaping the weight, click, and tone of kick drums — purpose-built compressor, transient punch/body shaping, 3-band EQ with live spectrum analysis, and match-loudness output metering.",
    version: "0.1.0",
    formats: ["VST3"],
    sourceUrl: "https://github.com/ReggieSackey/thumper",
    availabilityNote:
      "macOS builds are Apple Silicon (M-series). An Intel Mac build is on the roadmap.",
    assets: [
      {
        platform: "mac-apple-silicon",
        url: "https://github.com/ReggieSackey/thumper/releases/latest/download/Thumper-macOS-AppleSilicon.zip",
        size: "~33 MB",
        format: "VST3, arm64",
      },
      {
        platform: "windows-x64",
        url: "https://github.com/ReggieSackey/thumper/releases/latest/download/Thumper-Windows-x64.zip",
        size: "~28 MB",
        format: "VST3, x64",
      },
    ],
  },
];

export const PLATFORM_LABELS: Record<DownloadPlatform, string> = {
  "mac-apple-silicon": "macOS · Apple Silicon",
  "mac-intel": "macOS · Intel",
  "windows-x64": "Windows · 64-bit",
};

export const appBySlug = (slug: string): DownloadApp | undefined =>
  DOWNLOAD_APPS.find((app) => app.slug === slug);
