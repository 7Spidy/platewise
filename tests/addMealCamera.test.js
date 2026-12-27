import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import PWAddMeal from '../client/src/components/PWAddMeal.jsx';
import { cameraWasBlocked } from '../client/src/lib/camera.js';

// React lives in client/node_modules, so resolve it from there.
const require = createRequire(new URL('../client/package.json', import.meta.url));
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

describe('Take photo button', () => {
  // The dashed ring is an absolutely positioned svg, so it paints above the button.
  // Unless it ignores pointer events it swallows every tap meant for the button.
  it('is not covered by the decorative ring', () => {
    const html = renderToStaticMarkup(createElement(PWAddMeal, { onClose() {}, onAnalyzed() {} }));
    const ring = html.match(/<svg[^>]*viewBox="0 0 280 280"[^>]*>/)?.[0];
    expect(ring).toBeTruthy();
    expect(html).toContain('aria-label="Take photo"');
    expect(ring).toContain('pointer-events:none');
  });
});

describe('cameraWasBlocked', () => {
  it('is true when the camera input cancels almost at once', () => {
    expect(cameraWasBlocked(1000, 1030)).toBe(true);
  });

  it('is false when someone opened the camera and backed out', () => {
    expect(cameraWasBlocked(1000, 4000)).toBe(false);
  });

  it('is false when the camera was never tapped', () => {
    expect(cameraWasBlocked(null, 30)).toBe(false);
  });
});
