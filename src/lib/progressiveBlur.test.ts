import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScrollHideState } from '../hooks/useScrollDirectionHide';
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

test('scaleEdgeBlurLayers preserves [1, 2, 3, 6, 12] at default 12px and scales cleanly', () => {
  assert.deepEqual([...DEFAULT_EDGE_BLUR_LAYERS], [1, 2, 3, 6, 12]);
  assert.deepEqual(scaleEdgeBlurLayers(12), [1, 2, 3, 6, 12]);
  assert.deepEqual(scaleEdgeBlurLayers(24), [2, 4, 6, 12, 24]);
  assert.deepEqual(scaleEdgeBlurLayers(0), [0, 0, 0, 0, 0]);
  assert.deepEqual(scaleEdgeBlurLayers(-4), [0, 0, 0, 0, 0]);
});

