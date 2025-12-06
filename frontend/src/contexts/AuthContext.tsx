import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { login as loginAPI, getProfile } from "@/api/auth"; // seu serviço atualizado
import { showError } from "@/utils/toast";

interface User {
  id: string;
  email: string;
  name?: string;
  photo?: string;
}

interface AuthTokens {
  token: string
}

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user && !!tokens;

  // Carregar dados do localStorage
  useEffect(() => {
    const storedTokens = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (storedTokens && storedUser) {
      setTokens({token: JSON.parse(storedTokens)});
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // Login
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const data = await loginAPI(email, password);
      if (!data) return false;

      const { token, user } = data;
      setTokens({ token: token });
      localStorage.setItem("token", token);
      setUser(user)
      localStorage.setItem("User", JSON.stringify(user))
      
      return true;
    } catch (err) {
      console.error(err);
      showError("Falha ao fazer login");
      return false;
    }
  };

  // Logout
  const logout = () => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  // Atualizar dados do usuário
  const updateUser = (userData: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...userData };
    setUser(updated);
    localStorage.setItem("user", JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{ user, tokens, isAuthenticated, login, logout, updateUser, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
};
