import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SIGNUPS_CLOSED_MESSAGE,
  extractTeamStoragePath,
  getPublicFounderMember,
  getPublicVisibleTeamMembers,
  getSignupsClosedMessage,
  getTeamMemberInitials,
  isNewSignupAllowed,
  sanitizeAboutTeamInput,
  sanitizeTeamImageUrl,
  type AboutTeamMember,
} from './aboutTeam.ts';

function makeMember(overrides: Partial<AboutTeamMember> = {}): AboutTeamMember {
  return {
    id: overrides.id ?? 'm-1',
    name: overrides.name ?? 'Asik Ikbal',
    role: overrides.role ?? 'Founder & CEO',
    focus: overrides.focus ?? 'Product vision',
    bio: overrides.bio ?? 'Building tools for local shops.',
    image_url: overrides.image_url ?? 'https://demo.supabase.co/storage/v1/object/public/site-assets/team/asik.webp',
    is_public: overrides.is_public ?? true,
    is_founder: overrides.is_founder ?? false,
    founder_quote: overrides.founder_quote ?? null,
    sort_order: overrides.sort_order ?? 1,
    created_at: overrides.created_at ?? '2026-12-12T00:00:00Z',
    updated_at: overrides.updated_at ?? '2026-12-12T00:00:00Z',
  };
}

test('sanitizeTeamImageUrl allows https URLs and blocks unsafe/local URLs', () => {
  assert.equal(
    sanitizeTeamImageUrl('https://abc.supabase.co/storage/v1/object/public/site-assets/team/a.webp'),
    'https://abc.supabase.co/storage/v1/object/public/site-assets/team/a.webp',
  );
  assert.equal(sanitizeTeamImageUrl(''), null);
  assert.equal(sanitizeTeamImageUrl(null), null);
  assert.equal(sanitizeTeamImageUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeTeamImageUrl('data:image/png;base64,AAAA'), null);
  assert.equal(sanitizeTeamImageUrl('/images/about/team-asik.webp'), null);
  assert.equal(sanitizeTeamImageUrl('http://insecure.example.com/photo.webp'), null);
});

test('sanitizeAboutTeamInput validates required fields and trims/bounds payload', () => {
  const missingName = sanitizeAboutTeamInput({ name: '   ', role: 'CEO' });
  assert.equal(missingName.ok, false);

  const missingRole = sanitizeAboutTeamInput({ name: 'Asik', role: '' });
  assert.equal(missingRole.ok, false);

  const badUrl = sanitizeAboutTeamInput({
    name: 'Asik',
    role: 'CEO',
    image_url: 'javascript:alert(1)',
  });
  assert.equal(badUrl.ok, false);

  const valid = sanitizeAboutTeamInput({
    name: '  Asik Ikbal  ',
    role: ' Founder & CEO ',
    focus: ' Product ',
    bio: '  Merchant first. ',
    image_url: 'https://abc.supabase.co/storage/v1/object/public/site-assets/team/asik.webp',
    is_public: false,
    is_founder: true,
    founder_quote: '  Local shops win. ',
    sort_order: -5,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.name, 'Asik Ikbal');
    assert.equal(valid.value.role, 'Founder & CEO');
    assert.equal(valid.value.is_public, false);
    assert.equal(valid.value.is_founder, true);
    assert.equal(valid.value.founder_quote, 'Local shops win.');
    assert.equal(valid.value.sort_order, 0);
  }
});

test('getPublicVisibleTeamMembers excludes hidden members and sorts by sort_order', () => {
  const list = [
    makeMember({ id: '3', name: 'Samira', sort_order: 3, is_public: true }),
    makeMember({ id: '2', name: 'Nadia', sort_order: 1, is_public: false }),
    makeMember({ id: '1', name: 'Asik', sort_order: 0, is_public: true }),
  ];

  const visible = getPublicVisibleTeamMembers(list);
  assert.deepEqual(
    visible.map((m) => m.name),
    ['Asik', 'Samira'],
  );
});

test('getPublicFounderMember returns null when founder is hidden', () => {
  const hiddenFounder = [
    makeMember({ id: '1', name: 'Asik', is_founder: true, is_public: false }),
    makeMember({ id: '2', name: 'Nadia', is_founder: false, is_public: true }),
  ];
  assert.equal(getPublicFounderMember(hiddenFounder), null);

  const visibleFounder = [
    makeMember({ id: '1', name: 'Asik', is_founder: true, is_public: true }),
    makeMember({ id: '2', name: 'Nadia', is_founder: false, is_public: true }),
  ];
  assert.equal(getPublicFounderMember(visibleFounder)?.name, 'Asik');
});

test('extractTeamStoragePath extracts only team/ paths in site-assets bucket', () => {
  assert.equal(
    extractTeamStoragePath('https://proj.supabase.co/storage/v1/object/public/site-assets/team/asik_123.webp'),
    'team/asik_123.webp',
  );
  assert.equal(
    extractTeamStoragePath('https://proj.supabase.co/storage/v1/object/public/site-assets/other-user/avatar.webp'),
    null,
  );
  assert.equal(
    extractTeamStoragePath('https://proj.supabase.co/storage/v1/object/public/site-assets/team/../secret.webp'),
    null,
  );
});

test('getTeamMemberInitials formats single and multi-word names', () => {
  assert.equal(getTeamMemberInitials('Asik Ikbal'), 'AI');
  assert.equal(getTeamMemberInitials('Nadia'), 'NA');
  assert.equal(getTeamMemberInitials(''), 'TM');
});

test('signup toggle helpers default to open and respect disabled state + custom message', () => {
  assert.equal(isNewSignupAllowed(null), true);
  assert.equal(isNewSignupAllowed({ allow_new_signups: true }), true);
  assert.equal(isNewSignupAllowed({ allow_new_signups: false }), false);
  assert.equal(getSignupsClosedMessage(null), DEFAULT_SIGNUPS_CLOSED_MESSAGE);
  assert.equal(
    getSignupsClosedMessage({ signups_closed_message: '  Invites only right now.  ' }),
    'Invites only right now.',
  );
});
