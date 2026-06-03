/**
 * @file flash.js
 * @description One-shot flash messages across route navigations (e.g. after logout).
 *
 * Uses sessionStorage (not localStorage) so messages survive a redirect but clear when
 * the tab closes. Pattern: setFlash() before navigate(), consumeFlash() on mount of
 * the destination page (Login reads success message after sign-out).
 */

/** sessionStorage key — namespaced to avoid collisions with other apps on same origin */
const FLASH_KEY = 'fems_flash';

/**
 * Store a transient alert for the next page load.
 *
 * @param {string} message — User-visible text
 * @param {'success'|'error'} [type='success'] — Maps to alert-success / alert-error CSS
 */
export function setFlash(message, type = 'success') {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type }));
}

/**
 * Read and remove the flash payload (consume-once semantics).
 *
 * @returns {{ message: string, type: string } | null}
 */
export function consumeFlash() {
  const raw = sessionStorage.getItem(FLASH_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(FLASH_KEY);
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
