import React from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Eye button that toggles the visibility of a password input.
 *
 * @param {Object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onToggle
 * @param {string} [props.className] - Positioning/colour classes for the button
 */
const PasswordVisibilityToggle = ({
  visible,
  onToggle,
  className = 'absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-900',
}) => (
  <button
    type="button"
    tabIndex={-1}
    className={className}
    onClick={onToggle}
    aria-label={visible ? 'Hide password' : 'Show password'}
  >
    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
  </button>
);

export default PasswordVisibilityToggle;
