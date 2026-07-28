/** Form validation helpers shared across settings and profile forms. */

export const NAME_PATTERN = /^[A-Za-z][A-Za-z\s'-]{1,63}$/;

/**
 * Validates a person's name field.
 * @param {string} value
 * @param {string} label - Field label used in the messages, e.g. 'First name'
 * @returns {string} Error message, or '' when valid.
 */
export const validateName = (value, label) => {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
  if (trimmed.length > 64) return `${label} must be 64 characters or less.`;
  if (!NAME_PATTERN.test(trimmed)) return `${label} can only include letters, spaces, apostrophes, and hyphens.`;
  return '';
};
