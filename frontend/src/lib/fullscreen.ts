/** Cross-browser fullscreen API helpers */

type LegacyFullscreenElement = Element & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type LegacyFullscreenDocument = Document & {
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
};

export function requestFullscreen(el: Element = document.documentElement) {
  const d = el as LegacyFullscreenElement;
  return (
    d.requestFullscreen?.() ||
    d.webkitRequestFullscreen?.() ||
    d.mozRequestFullScreen?.() ||
    d.msRequestFullscreen?.()
  );
}

export function exitFullscreen() {
  const d = document as LegacyFullscreenDocument;
  return (
    d.exitFullscreen?.() ||
    d.webkitExitFullscreen?.() ||
    d.mozCancelFullScreen?.() ||
    d.msExitFullscreen?.()
  );
}

export function isFullscreen(): boolean {
  const d = document as LegacyFullscreenDocument;
  return !!(
    d.fullscreenElement ||
    d.webkitFullscreenElement ||
    d.mozFullScreenElement ||
    d.msFullscreenElement
  );
}

export function toggleFullscreen(el?: Element) {
  if (isFullscreen()) return exitFullscreen();
  return requestFullscreen(el);
}
