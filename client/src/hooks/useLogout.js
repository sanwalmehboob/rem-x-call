import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Sign-out action for the dashboard shells, with in-flight state for the button.
 * @returns {{ handleLogout: () => Promise<void>, isLoggingOut: boolean }}
 */
export const useLogout = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }, [logout, navigate]);

  return { handleLogout, isLoggingOut };
};
