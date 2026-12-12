import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSocialLinksOnboardingFallback,
  extractSignupOnboardingFromRow,
  getInterestLabel,
  getPersonaDisplay,
  MAX_INTERESTS_COUNT,
  MAX_PERSONA_LENGTH,
  normalizeSignupInterests,
  normalizeSignupOnboarding,
} from './signupOnboarding';

test('normalizeSignupOnboarding trims, deduplicates, and stamps completedAt when data is present', () => {
  const result = normalizeSignupOnboarding(
    {
      persona: '  business  ',
      interests: ['ecommerce', 'templates', 'Ecommerce', '  ', 'domain'],
      heardFrom: '  YouTube  ',
    },
    '2026-12-12T10:30:00.000Z',
  );

  assert.equal(result.signup_persona, 'business');
  assert.deepEqual(result.signup_interests, ['ecommerce', 'templates', 'domain']);
  assert.equal(result.referral_source, 'YouTube');
  assert.equal(result.onboarding_completed_at, '2026-12-12T10:30:00.000Z');
});

test('normalizeSignupOnboarding enforces length and item count bounds', () => {
  const longPersona = 'a'.repeat(MAX_PERSONA_LENGTH + 40);
  const manyInterests = Array.from({ length: MAX_INTERESTS_COUNT + 10 }, (_, idx) => `interest_${idx}`);
  const result = normalizeSignupOnboarding({
    persona: longPersona,
    interests: manyInterests,
    heardFrom: '',
  });

  assert.equal(result.signup_persona?.length, MAX_PERSONA_LENGTH);
  assert.equal(result.signup_interests.length, MAX_INTERESTS_COUNT);
  assert.equal(result.referral_source, null);
});

test('normalizeSignupInterests parses JSON array string and CSV string fallbacks', () => {
  assert.deepEqual(normalizeSignupInterests('["ecommerce","portfolio"]'), ['ecommerce', 'portfolio']);
  assert.deepEqual(normalizeSignupInterests('templates, blog, templates'), ['templates', 'blog']);
});

test('getPersonaDisplay and getInterestLabel map known IDs and format unknown custom values', () => {
  assert.deepEqual(getPersonaDisplay('business'), {
    title: 'Business Owner',
    subtitle: 'Running a local or online shop',
  });
  assert.deepEqual(getPersonaDisplay('agency'), {
    title: 'Agency',
    subtitle: 'Managing multiple client sites',
  });
  assert.deepEqual(getPersonaDisplay('freelancer'), {
    title: 'Freelancer',
    subtitle: null,
  });

  assert.equal(getInterestLabel('templates'), 'Website Templates');
  assert.equal(getInterestLabel('ecommerce'), 'Ecommerce');
  assert.equal(getInterestLabel('domain'), 'Custom Domain');
  assert.equal(getInterestLabel('analytics'), 'Analytics');
});

test('extractSignupOnboardingFromRow reads dedicated columns first', () => {
  const resolved = extractSignupOnboardingFromRow({
    signup_persona: 'developer',
    signup_interests: ['templates', 'ecommerce'],
    referral_source: 'YouTube',
    onboarding_completed_at: '2026-12-12T11:00:00.000Z',
    social_links: {
      _signup_persona: 'individual',
      _signup_referral: 'Other',
    },
  });

  assert.equal(resolved.hasAnyData, true);
  assert.equal(resolved.personaId, 'developer');
  assert.equal(resolved.personaTitle, 'Developer');
  assert.equal(resolved.personaSubtitle, 'Building for clients or myself');
  assert.deepEqual(resolved.interests, [
    { id: 'templates', label: 'Website Templates' },
    { id: 'ecommerce', label: 'Ecommerce' },
  ]);
  assert.equal(resolved.referralSource, 'YouTube');
  assert.equal(resolved.completedAt, '2026-12-12T11:00:00.000Z');
});

test('extractSignupOnboardingFromRow falls back to social_links before migration is applied', () => {
  const fallbackSocial = buildSocialLinksOnboardingFallback(
    { website: 'https://example.com' },
    normalizeSignupOnboarding(
      {
        persona: 'business',
        interests: ['ecommerce', 'domain'],
        heardFrom: 'Social Media',
      },
      '2026-12-12T12:00:00.000Z',
    ),
  );

  assert.equal(fallbackSocial.website, 'https://example.com');

  const resolved = extractSignupOnboardingFromRow({
    social_links: fallbackSocial,
  });

  assert.equal(resolved.hasAnyData, true);
  assert.equal(resolved.personaTitle, 'Business Owner');
  assert.deepEqual(resolved.interests, [
    { id: 'ecommerce', label: 'Ecommerce' },
    { id: 'domain', label: 'Custom Domain' },
  ]);
  assert.equal(resolved.referralSource, 'Social Media');
  assert.equal(resolved.completedAt, '2026-12-12T12:00:00.000Z');
});

test('extractSignupOnboardingFromRow returns empty state for legacy accounts', () => {
  const resolved = extractSignupOnboardingFromRow({
    signup_persona: null,
    signup_interests: [],
    referral_source: null,
    onboarding_completed_at: null,
    social_links: null,
  });

  assert.equal(resolved.hasAnyData, false);
  assert.equal(resolved.personaTitle, null);
  assert.deepEqual(resolved.interests, []);
  assert.equal(resolved.referralSource, null);
});
