import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Reads and writes a search term stored in the URL query string, so list
 * filters survive reloads and back/forward navigation.
 *
 * @param {string} [key] - Query-string parameter name
 * @returns {[string, (value: string) => void, URLSearchParams]} current value,
 * setter, and the full query string for links that must preserve it
 */
export const useSearchQueryParam = (key = 'q') => {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(key) || '';

  const setValue = useCallback(
    (next) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          const v = String(next ?? '');
          if (v.trim()) params.set(key, v);
          else params.delete(key);
          return params;
        },
        { replace: true }
      );
    },
    [key, setSearchParams]
  );

  return [value, setValue, searchParams];
};
