import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem('zavio_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/profile')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('zavio_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('zavio_token', data.token);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name.split(' ')[0]}`);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('zavio_token', data.token);
    setUser(data.user);
    showToast('Welcome to Zavio Fashion Atelier');
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('zavio_token');
    setUser(null);
    showToast('Signed out gracefully');
  };

  const toggleWishlist = async (productId) => {
    if (!user) {
      showToast('Please sign in to save garments to your wishlist', 'error');
      return false;
    }
    const { data } = await api.post(`/auth/wishlist/${productId}`);
    setUser((prev) => ({ ...prev, wishlist: data.wishlist }));
    showToast(data.added ? 'Saved to your wishlist' : 'Removed from wishlist');
    return true;
  };

  const isWishlisted = (productId) => {
    if (!user?.wishlist) return false;
    return user.wishlist.some((item) => (item._id || item) === productId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
