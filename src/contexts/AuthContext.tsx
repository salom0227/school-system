import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Role } from '../types';
import { UsersStore } from '../store';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  loading: boolean;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  phone?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('edums_user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('edums_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    await new Promise(r => setTimeout(r, 600));

    const allUsers = UsersStore.getAll();
    const found = allUsers.find(u => u.email === email && u.password === password);
    if (!found) {
      return { success: false, error: 'Invalid email or password' };
    }

    const { password: _, ...safeUser } = found;
    const userToStore = { ...safeUser, password: found.password };
    localStorage.setItem('edums_user', JSON.stringify(userToStore));
    localStorage.setItem('edums_token', `jwt_${found.id}_${Date.now()}`);
    setUser(userToStore);
    return { success: true };
  };

  const register = async (data: RegisterData) => {
    await new Promise(r => setTimeout(r, 600));

    const allUsers = UsersStore.getAll();

    if (allUsers.some(u => u.email === data.email)) {
      return { success: false, error: 'Email already exists' };
    }

    const newUser: User = {
      id: `${data.role}-${Date.now()}`,
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      phone: data.phone,
      createdAt: new Date().toISOString().split('T')[0],
    };

    UsersStore.create(newUser);
    localStorage.setItem('edums_user', JSON.stringify(newUser));
    localStorage.setItem('edums_token', `jwt_${newUser.id}_${Date.now()}`);
    setUser(newUser);
    return { success: true };
  };

  const logout = () => {
    localStorage.removeItem('edums_user');
    localStorage.removeItem('edums_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
