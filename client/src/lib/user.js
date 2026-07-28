/** Display name and avatar helpers shared by the dashboard shells and headers. */

const AVATAR_API = 'https://ui-avatars.com/api/';

/**
 * Full name, falling back to username, email and finally `fallback`.
 * @param {Object} user
 * @param {string} [fallback]
 */
export const getUserDisplayName = (user, fallback = 'User') => {
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  return fullName || user?.username || user?.email || fallback;
};

/**
 * Generated placeholder avatar for a label.
 * @param {string} label
 * @param {Object} [options]
 * @param {string} [options.background]
 * @param {string} [options.color]
 * @param {number} [options.size]
 */
export const getPlaceholderAvatarUrl = (label, { background = 'f4f5f7', color, size } = {}) => {
  const params = new URLSearchParams({ name: label || 'User', background });
  if (color) params.set('color', color);
  if (size) params.set('size', String(size));
  return `${AVATAR_API}?${params.toString()}`;
};

/** Profile image of a user, or a generated placeholder for header/sidebar avatars. */
export const getUserAvatarUrl = (user) =>
  user?.profileImageUrl ||
  getPlaceholderAvatarUrl(user?.username || user?.email || 'User', {
    background: 'e5e7eb',
    color: '374151',
    size: 128,
  });
