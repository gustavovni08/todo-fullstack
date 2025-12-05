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
  accessToken: string;
  refreshToken: string;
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
    const storedTokens = localStorage.getItem("authTokens");
    const storedUser = localStorage.getItem("user");

    if (storedTokens && storedUser) {
      setTokens(JSON.parse(storedTokens));
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // Login
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const data = await loginAPI(email, password);
      if (!data) return false;

      const { accessToken, refreshToken } = data;
      setTokens({ accessToken, refreshToken });
      localStorage.setItem("authTokens", JSON.stringify({ accessToken, refreshToken }));

      // Buscar perfil do usuário
      const profile = await getProfile(accessToken);
      if (profile) {
        setUser(profile);
        localStorage.setItem("user", JSON.stringify(profile));
      }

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
    localStorage.removeItem("authTokens");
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
