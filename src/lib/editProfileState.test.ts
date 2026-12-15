import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeProfileCompleteness,
  isProfileDraftDirty,
  shouldPersistAccountUsername,
  shouldShowTopSaveButton,
  type ProfileDraft,
} from './editProfileState.ts';

const baseDraft: ProfileDraft = {
  fullName: 'Arjun Mehta',
  username: 'arjunstudio',
  phone: '+91 9876543210',
  bio: 'Building digital products & clean client storefronts.',
  role: 'Creator',
  website: 'https://arjunstudio.in',
  userLocation: 'Kolkata, West Bengal, India',
  github: '',
  instagram: 'https://instagram.com/arjunstudio',
  youtube: '',
  avatarUrl: 'https://example.com/avatar.jpg',
};

describe('Edit Profile View <-> Edit state rules', () => {
  it('hides the top Save button in View mode and in clean Edit mode before any edit', () => {
    assert.equal(shouldShowTopSaveButton({ isEditing: false, isDirty: false }), false);
    assert.equal(shouldShowTopSaveButton({ isEditing: false, isDirty: true }), false);
    assert.equal(shouldShowTopSaveButton({ isEditing: true, isDirty: false }), false);
    assert.equal(isProfileDraftDirty(baseDraft, { ...baseDraft }), false);
  });

  it('shows the top Save button once any field is modified and hides it again when reverted', () => {
    const editedBio: ProfileDraft = { ...baseDraft, bio: 'Updated bio for my studio.' };
    const dirty = isProfileDraftDirty(editedBio, baseDraft);
    assert.equal(dirty, true);
    assert.equal(shouldShowTopSaveButton({ isEditing: true, isDirty: dirty }), true);

    const reverted: ProfileDraft = { ...editedBio, bio: baseDraft.bio };
    const dirtyAfterRevert = isProfileDraftDirty(reverted, baseDraft);
    assert.equal(dirtyAfterRevert, false);
    assert.equal(shouldShowTopSaveButton({ isEditing: true, isDirty: dirtyAfterRevert }), false);
  });

  it('keeps Save visible while saving and hides it once Edit mode auto-closes', () => {
    assert.equal(
      shouldShowTopSaveButton({ isEditing: true, isDirty: false, saving: true }),
      true,
    );
    assert.equal(
      shouldShowTopSaveButton({ isEditing: false, isDirty: false, saving: false }),
      false,
    );
  });

  it('skips account username persistence when username is unchanged and persists when modified or unset', () => {
    assert.equal(
      shouldPersistAccountUsername({ nextUsername: 'arjunstudio', savedUsername: 'arjunstudio' }),
      false,
    );
    assert.equal(
      shouldPersistAccountUsername({ nextUsername: '@ArjunStudio ', savedUsername: 'arjunstudio' }),
      false,
    );
    assert.equal(
      shouldPersistAccountUsername({ nextUsername: 'arjun_pro', savedUsername: 'arjunstudio' }),
      true,
    );
    assert.equal(
      shouldPersistAccountUsername({ nextUsername: 'arjunstudio', savedUsername: '' }),
      true,
    );
  });

  it('computes profile completeness accurately', () => {
    const full = computeProfileCompleteness(baseDraft);
    assert.equal(full.percent, 100);
    assert.equal(full.missingLabels.length, 0);

    const partial = computeProfileCompleteness({
      ...baseDraft,
      avatarUrl: '',
      bio: '',
      website: '',
      instagram: '',
    });
    assert.equal(partial.completed, 5);
    assert.equal(partial.total, 8);
    assert.deepEqual(partial.missingLabels, ['Profile photo', 'Bio', 'Social or website link']);
  });
});
