import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScrollHideState } from '../hooks/useScrollDirectionHide';
import {
  clampMaxBlur,
  clampZoneHeight,
  progressiveBlurStore,
  PROGRESSIVE_BLUR_DEFAULTS,
} from './progressiveBlurStore';
import {
  DEFAULT_EDGE_BLUR_LAYERS,
  scaleEdgeBlurLayers,
} from '../components/ui/edge-blur';

test('computeScrollHideState hides on scroll down and reveals on scroll up or edges', () => {
  // Near top stays visible even when scrolling down slightly
  assert.equal(
    computeScrollHideState({ currentY: 32, lastY: 10, wasHidden: false, maxScrollY: 1000 }),
    false,
  );

  // Scrolling down past top threshold hides bottom bar
  assert.equal(
    computeScrollHideState({ currentY: 140, lastY: 100, wasHidden: false, maxScrollY: 1000 }),
    true,
  );

  // Small jitter below deltaThreshold preserves current state
  assert.equal(
    computeScrollHideState({ currentY: 136, lastY: 140, wasHidden: true, maxScrollY: 1000 }),
    true,
  );

  // Scrolling up reveals bottom bar
  assert.equal(
    computeScrollHideState({ currentY: 120, lastY: 140, wasHidden: true, maxScrollY: 1000 }),
    false,
  );

  // Near bottom reveals bottom bar
  assert.equal(
    computeScrollHideState({ currentY: 970, lastY: 940, wasHidden: true, maxScrollY: 1000 }),
    false,
  );
});

test('progressiveBlurStore clamps blur strength (0-24) and height (60-180) and toggles top blur', () => {
  progressiveBlurStore.reset();
  assert.deepEqual(progressiveBlurStore.getSnapshot(), PROGRESSIVE_BLUR_DEFAULTS);

  assert.equal(clampMaxBlur(-5), 0);
  assert.equal(clampMaxBlur(99), 24);
  assert.equal(clampMaxBlur(12.34), 12.3);

  assert.equal(clampZoneHeight(10), 60);
  assert.equal(clampZoneHeight(400), 180);
  assert.equal(clampZoneHeight(134.6), 135);

  progressiveBlurStore.setMaxBlur(30);
  progressiveBlurStore.setZoneHeight(250);
  progressiveBlurStore.setTopEnabled(false);

  assert.deepEqual(progressiveBlurStore.getSnapshot(), {
    maxBlurPx: 24,
    zoneHeightPx: 180,
    topEnabled: false,
  });

  progressiveBlurStore.reset();
});

test('scaleEdgeBlurLayers preserves [1, 2, 3, 6, 12] at default 12px and scales cleanly', () => {
  assert.deepEqual([...DEFAULT_EDGE_BLUR_LAYERS], [1, 2, 3, 6, 12]);
  assert.deepEqual(scaleEdgeBlurLayers(12), [1, 2, 3, 6, 12]);
  assert.deepEqual(scaleEdgeBlurLayers(24), [2, 4, 6, 12, 24]);
  assert.deepEqual(scaleEdgeBlurLayers(0), [0, 0, 0, 0, 0]);
  assert.deepEqual(scaleEdgeBlurLayers(-4), [0, 0, 0, 0, 0]);
});

