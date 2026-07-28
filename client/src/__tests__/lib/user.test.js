import { describe, expect, it } from 'vitest';
import { getPlaceholderAvatarUrl, getUserAvatarUrl, getUserDisplayName } from '../../lib/user';
import { validateName } from '../../lib/validation';

describe('user helpers', () => {
  it('prefers the full name, then username, then email', () => {
    expect(getUserDisplayName({ firstName: 'Ada', lastName: 'Lovelace' })).toBe('Ada Lovelace');
    expect(getUserDisplayName({ firstName: 'Ada' })).toBe('Ada');
    expect(getUserDisplayName({ username: 'ada' })).toBe('ada');
    expect(getUserDisplayName({ email: 'ada@example.com' })).toBe('ada@example.com');
    expect(getUserDisplayName(null, 'Admin')).toBe('Admin');
  });

  it('builds placeholder avatar urls', () => {
    const url = getPlaceholderAvatarUrl('ACME Corp', { size: 40 });
    expect(url).toContain('https://ui-avatars.com/api/?');
    expect(url).toContain('background=f4f5f7');
    expect(url).toContain('size=40');
    expect(new URL(url).searchParams.get('name')).toBe('ACME Corp');
  });

  it('uses the profile image when available', () => {
    expect(getUserAvatarUrl({ profileImageUrl: '/uploads/a.png' })).toBe('/uploads/a.png');
    expect(getUserAvatarUrl({ username: 'ada' })).toContain('ui-avatars.com');
  });
});

describe('validateName', () => {
  it('accepts valid names', () => {
    expect(validateName('Ada', 'First name')).toBe('');
    expect(validateName("O'Neil-Smith", 'Last name')).toBe('');
  });

  it('rejects empty, short, long and invalid names', () => {
    expect(validateName('  ', 'First name')).toBe('First name is required.');
    expect(validateName('A', 'First name')).toBe('First name must be at least 2 characters.');
    expect(validateName('a'.repeat(65), 'First name')).toBe('First name must be 64 characters or less.');
    expect(validateName('Ada1', 'First name')).toContain('can only include letters');
  });
});
