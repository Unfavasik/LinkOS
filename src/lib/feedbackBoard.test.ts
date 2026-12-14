import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOptimisticVote,
  buildAuthRedirectUrl,
  extractFeedbackTitleAndBody,
  filterAndSortPublicFeedback,
  formatRelativeFeedbackTime,
  getAuthRedirectBanner,
  safeReturnPath,
  type PublicFeedbackItem,
} from './feedbackBoard';

const SAMPLE_ITEMS: PublicFeedbackItem[] = [
  {
    id: '11111111-2222-4333-8444-555555555501',
    feedback_type: 'feature_request',
    message: 'Dark mode for editor\n\nAdd an optional dark theme in the editor.',
    rating: 5,
    status: 'planned',
    admin_response: 'On our roadmap.',
    author_label: 'Aarav',
    votes_count: 42,
    viewer_has_voted: false,
    created_at: '2026-12-11T10:00:00.000Z',
    updated_at: '2026-12-12T10:00:00.000Z',
  },
  {
    id: '11111111-2222-4333-8444-555555555502',
    feedback_type: 'bug',
    message: 'Mobile menu issue\n\nBackdrop tap should dismiss drawer.',
    rating: 4,
    status: 'resolved',
    admin_response: 'Fixed in latest release.',
    author_label: 'Nadia',
    votes_count: 18,
    viewer_has_voted: true,
    created_at: '2026-12-12T10:00:00.000Z',
    updated_at: '2026-12-12T15:00:00.000Z',
  },
  {
    id: '11111111-2222-4333-8444-555555555503',
    feedback_type: 'general',
    message: 'Custom domain guide\n\nAdd Cloudflare DNS screenshots.\n\nScreenshot (WebP): https://example.com/test.webp',
    rating: null,
    status: 'reviewed',
    admin_response: null,
    author_label: 'Meera',
    votes_count: 24,
    viewer_has_voted: false,
    created_at: '2026-12-09T10:00:00.000Z',
    updated_at: '2026-12-09T10:00:00.000Z',
  },
];

test('extractFeedbackTitleAndBody splits subject/body and strips screenshot attachment URLs', () => {
  const parsed = extractFeedbackTitleAndBody(SAMPLE_ITEMS[2].message);
  assert.equal(parsed.title, 'Custom domain guide');
  assert.equal(parsed.body, 'Add Cloudflare DNS screenshots.');
});

test('formatRelativeFeedbackTime formats minutes, hours, days, and weeks', () => {
  const now = new Date('2026-12-13T12:00:00.000Z').getTime();
  assert.equal(formatRelativeFeedbackTime('2026-12-13T11:59:30.000Z', now), 'Just now');
  assert.equal(formatRelativeFeedbackTime('2026-12-13T09:00:00.000Z', now), '3h ago');
  assert.equal(formatRelativeFeedbackTime('2026-12-11T12:00:00.000Z', now), '2 days ago');
  assert.equal(formatRelativeFeedbackTime('2026-12-06T12:00:00.000Z', now), '1 week ago');
});

test('filterAndSortPublicFeedback filters by type, status, search query, and sorts correctly', () => {
  const trending = filterAndSortPublicFeedback(SAMPLE_ITEMS, {
    query: '',
    type: 'all',
    status: 'all',
    sort: 'trending',
  });
  assert.deepEqual(
    trending.map((item) => item.id),
    [SAMPLE_ITEMS[0].id, SAMPLE_ITEMS[2].id, SAMPLE_ITEMS[1].id],
  );

  const recent = filterAndSortPublicFeedback(SAMPLE_ITEMS, {
    query: '',
    type: 'all',
    status: 'all',
    sort: 'recent',
  });
  assert.equal(recent[0].id, SAMPLE_ITEMS[1].id);

  const queryMatch = filterAndSortPublicFeedback(SAMPLE_ITEMS, {
    query: 'cloudflare',
    type: 'all',
    status: 'all',
    sort: 'trending',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, SAMPLE_ITEMS[2].id);

  const bugsOnly = filterAndSortPublicFeedback(SAMPLE_ITEMS, {
    query: '',
    type: 'bug',
    status: 'resolved',
    sort: 'trending',
  });
  assert.equal(bugsOnly.length, 1);
  assert.equal(bugsOnly[0].id, SAMPLE_ITEMS[1].id);
});

test('buildAuthRedirectUrl and safeReturnPath block open redirects and encode pending votes', () => {
  assert.equal(safeReturnPath('https://evil.com', '/help/feedback/recent'), '/help/feedback/recent');
  assert.equal(safeReturnPath('//evil.com', '/help/feedback/recent'), '/help/feedback/recent');
  assert.equal(safeReturnPath('/help/feedback/recent', '/dashboard'), '/help/feedback/recent');

  const url = buildAuthRedirectUrl('login', '/help/feedback/recent', '11111111-2222-4333-8444-555555555501');
  assert.equal(
    url,
    '/login?redirect=%2Fhelp%2Ffeedback%2Frecent%3Fvote%3D11111111-2222-4333-8444-555555555501',
  );
});

test('applyOptimisticVote toggles vote state and adjusts count cleanly', () => {
  const upvoted = applyOptimisticVote(SAMPLE_ITEMS, SAMPLE_ITEMS[0].id);
  assert.equal(upvoted[0].viewer_has_voted, true);
  assert.equal(upvoted[0].votes_count, 43);

  const unvoted = applyOptimisticVote(SAMPLE_ITEMS, SAMPLE_ITEMS[1].id);
  assert.equal(unvoted[1].viewer_has_voted, false);
  assert.equal(unvoted[1].votes_count, 17);
});

test('getAuthRedirectBanner provides tailored messaging for vote, board, and inbox redirects', () => {
  const voteBanner = getAuthRedirectBanner('/help/feedback/recent?vote=11111111-2222-4333-8444-555555555501');
  assert.ok(voteBanner?.title.includes('upvote'));

  const boardBanner = getAuthRedirectBanner('/help/feedback/recent');
  assert.ok(boardBanner?.title.includes('Recent Feedback'));

  const external = getAuthRedirectBanner('https://evil.example');
  assert.equal(external, null);
});
