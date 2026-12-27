// When Android has the camera switched off for the browser, tapping a capture input
// opens nothing and the input fires `cancel` almost at once. A person who opens the
// camera and backs out takes longer than this.
const BLOCKED_WITHIN_MS = 800;

export function cameraWasBlocked(tappedAt, cancelledAt) {
  return tappedAt != null && cancelledAt - tappedAt < BLOCKED_WITHIN_MS;
}
