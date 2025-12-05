import { showSuccess, showError, showLoading, dismissToast } from "@/utils/toast";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

export interface User {
  id: string;
  name?: string;
  email: string;
  photo?: string;
}

export interface ProfileUpdateRequest {
  name?: string;
  email?: string;
  photo?: string;
}

// ------------------- LOGIN -------------------
export const login = async (email: string, password: string): Promise<LoginResponse | null> => {
  const loadingToastId = showLoading("Fazendo login...");
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, { // nova rota
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (response.ok) {
      const data: LoginResponse = await response.json();
      dismissToast(loadingToastId);
      showSuccess("Login realizado com sucesso!");
      return data;
    } else {
      throw new Error("Credenciais inválidas");
    }
  } catch (error) {
    dismissToast(loadingToastId);
    showError("Erro ao fazer login. Verifique suas credenciais.");
    console.error("Erro no login:", error);
    return null;
  }
};

// ------------------- REGISTER -------------------
export const register = async (email: string, password: string): Promise<LoginResponse | null> => {
  const loadingToastId = showLoading("Criando conta...");
  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, { // nova rota
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (response.ok) {
      const data = await response.json();
      dismissToast(loadingToastId);
      showSuccess("Conta criada com sucesso!");
      return { accessToken: "", refreshToken: "" }; // backend ainda não retorna token no register
    } else {
      throw new Error("Erro ao registrar usuário");
    }
  } catch (error) {
    dismissToast(loadingToastId);
    showError("Erro ao criar conta.");
    console.error("Erro no register:", error);
    return null;
  }
};

// ------------------- LOGOUT -------------------
export const logout = async (accessToken: string) => {
  const loadingToastId = showLoading("Saindo...");
  try {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });
    if (response.ok) {
      dismissToast(loadingToastId);
      showSuccess("Logout realizado com sucesso!");
      return true;
    }
    throw new Error("Erro ao fazer logout");
  } catch (error) {
    dismissToast(loadingToastId);
    showError("Erro ao fazer logout.");
    console.error("Erro no logout:", error);
    return false;
  }
};

// ------------------- GET PROFILE -------------------
export const getProfile = async (accessToken: string): Promise<User | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) throw new Error("Falha ao carregar perfil");
    return await response.json();
  } catch (error) {
    console.error("Erro ao carregar perfil:", error);
    return null;
  }
};

// ------------------- UPDATE PROFILE -------------------
export const updateProfile = async (
  accessToken: string,
  profileData: ProfileUpdateRequest
): Promise<User | null> => {
  const loadingToastId = showLoading("Atualizando perfil...");
  try {
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profileData),
    });
    if (!response.ok) throw new Error("Falha ao atualizar perfil");
    const data: User = await response.json();
    dismissToast(loadingToastId);
    showSuccess("Perfil atualizado com sucesso!");
    return data;
  } catch (error) {
    dismissToast(loadingToastId);
    showError("Erro ao atualizar perfil.");
    console.error("Erro ao atualizar perfil:", error);
    return null;
  }
};
