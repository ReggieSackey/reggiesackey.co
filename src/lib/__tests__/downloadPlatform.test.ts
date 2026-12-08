import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectDownloadPlatform,
  refinePlatformArch,
} from "../downloadPlatform";

/* navigator is stubbed per-test; these tests run in the node env where
 * `navigator` does not exist, matching SSR. */

type UaData = {
  userAgent?: string;
  platform?: string;
  uaDataPlatform?: string;
  architecture?: string;
  bitness?: string;
};

function stubNavigator(data: UaData | null) {
  const uaData = data?.uaDataPlatform
    ? {
        platform: data.uaDataPlatform,
        getHighEntropyValues: data.architecture
          ? vi.fn(async () => ({
              architecture: data.architecture,
              bitness: data.bitness ?? "64",
            }))
          : undefined,
      }
    : undefined;
  Object.defineProperty(globalThis, "navigator", {
    value: {
      userAgent: data?.userAgent ?? "",
      userAgentData: uaData,
    },
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  // @ts-expect-error test cleanup — remove the stubbed navigator
  delete globalThis.navigator;
});

describe("detectDownloadPlatform", () => {
  it("returns null without a navigator (SSR)", () => {
    // @ts-expect-error simulate SSR absence
    delete globalThis.navigator;
    expect(detectDownloadPlatform()).toBeNull();
  });

  it("prefers userAgentData platform for macOS (arch resolved async)", () => {
    stubNavigator({
      userAgent: "irrelevant",
      uaDataPlatform: "macOS",
    });
    expect(detectDownloadPlatform()).toEqual({
      platform: "mac-apple-silicon",
      source: "userAgentData",
      archKnown: false,
    });
  });

  it("prefers userAgentData platform for Windows", () => {
    stubNavigator({
      userAgent: "irrelevant",
      uaDataPlatform: "Windows",
    });
    expect(detectDownloadPlatform()).toEqual({
      platform: "windows-x64",
      source: "userAgentData",
      archKnown: true,
    });
  });

  it("falls back to the UA string when userAgentData is missing (Safari)", () => {
    stubNavigator({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    });
    const result = detectDownloadPlatform();
    expect(result?.platform).toBe("mac-apple-silicon");
    expect(result?.archKnown).toBe(false);
  });

  it("marks arch known when the UA contains arm64 (Firefox on Apple Silicon)", () => {
    stubNavigator({
      userAgent:
        "Mozilla/5.0 (Macintosh; arm64 Mac OS X 14.4; rv:125.0) Gecko/20100101 Firefox/125.0",
    });
    const result = detectDownloadPlatform();
    expect(result?.platform).toBe("mac-apple-silicon");
    expect(result?.archKnown).toBe(true);
  });

  it("detects Windows via the UA string", () => {
    stubNavigator({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    });
    expect(detectDownloadPlatform()).toEqual({
      platform: "windows-x64",
      source: "userAgent",
      archKnown: true,
  });
  });

  it("returns null for unknown platforms (Linux etc.)", () => {
    stubNavigator({
      userAgent:
        "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
    });
    expect(detectDownloadPlatform()).toBeNull();
  });
});

describe("refinePlatformArch", () => {
  it("resolves Mac x86 via high-entropy hints", async () => {
    stubNavigator({
      uaDataPlatform: "macOS",
      architecture: "x86",
    });
    await expect(refinePlatformArch()).resolves.toEqual({
      platform: "mac-intel",
      archKnown: true,
    });
  });

  it("resolves Mac arm via high-entropy hints", async () => {
    stubNavigator({
      uaDataPlatform: "macOS",
      architecture: "arm",
    });
    await expect(refinePlatformArch()).resolves.toEqual({
      platform: "mac-apple-silicon",
      archKnown: true,
    });
  });

  it("returns null when getHighEntropyValues is unavailable (Safari)", async () => {
    stubNavigator({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15",
    });
    await expect(refinePlatformArch()).resolves.toBeNull();
  });

  it("returns null on hint rejection", async () => {
    stubNavigator({
      uaDataPlatform: "macOS",
    });
    // architecture missing -> getHighEntropyValues undefined in stub
    await expect(refinePlatformArch()).resolves.toBeNull();
  });
});
