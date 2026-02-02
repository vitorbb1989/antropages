import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { getToken, removeToken } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle specific status codes
      switch (error.response.status) {
        case 401:
          // Unauthorized - remove token and redirect to login
          if (error.response.data?.code === 'TOKEN_EXPIRED') {
            toast.error('Sessão expirada. Faça login novamente.');
          } else {
            toast.error('Não autorizado');
          }
          removeToken();
          window.location.href = '/auth/login';
          break;

        case 403:
          toast.error('Acesso negado');
          break;

        case 429:
          toast.error('Muitas tentativas. Tente novamente em alguns minutos.');
          break;

        case 500:
          toast.error('Erro interno do servidor');
          break;

        default:
          if (!error.config?.skipToast) {
            const message = error.response.data?.message || 'Erro na requisição';
            toast.error(message);
          }
      }
    } else if (error.request) {
      toast.error('Erro de conexão. Verifique sua internet.');
    } else {
      toast.error('Erro inesperado');
    }

    return Promise.reject(error);
  }
);

// Types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    plan: 'free' | 'pro' | 'enterprise';
  };
  token: string;
}

export interface RegisterResponse extends LoginResponse {}

export interface MeResponse {
  success: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    plan: 'free' | 'pro' | 'enterprise';
    created_at: string;
  };
}

// Auth API
export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (name: string, email: string, password: string): Promise<RegisterResponse> => {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  me: async (): Promise<MeResponse> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  refresh: async (refreshToken: string): Promise<{ success: boolean; token: string }> => {
    const response = await api.post('/auth/refresh', { refreshToken });
    return response.data;
  },
};

// Editor API
export const editorApi = {
  processHTML: async (file: File): Promise<ApiResponse> => {
    const formData = new FormData();
    formData.append('htmlFile', file);

    const response = await api.post('/editor/process-html', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  processHTMLContent: async (htmlContent: string): Promise<ApiResponse> => {
    const response = await api.post('/editor/process-html', { htmlContent });
    return response.data;
  },

  createProject: async (projectData: {
    name: string;
    description?: string;
    originalHtml: string;
    framework: any;
    cssFiles: any[];
    elements: any[];
  }): Promise<ApiResponse> => {
    const response = await api.post('/editor/create-project', projectData);
    return response.data;
  },

  updateProjectElements: async (
    projectId: string,
    elements: any[],
    html: string
  ): Promise<ApiResponse> => {
    const response = await api.put(`/editor/projects/${projectId}/elements`, {
      elements,
      html,
    });
    return response.data;
  },

  exportProject: async (projectId: string, format: 'html' | 'zip' = 'html'): Promise<Blob> => {
    const response = await api.get(`/editor/projects/${projectId}/export`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },

  getFrameworkStats: async (): Promise<ApiResponse> => {
    const response = await api.get('/editor/framework-stats');
    return response.data;
  },
};

// Projects API
export const projectsApi = {
  getProjects: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    framework?: string;
  }): Promise<ApiResponse> => {
    const response = await api.get('/projects', { params });
    return response.data;
  },

  getProject: async (id: string): Promise<ApiResponse> => {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  updateProject: async (
    id: string,
    data: {
      name?: string;
      description?: string;
      status?: string;
    }
  ): Promise<ApiResponse> => {
    const response = await api.put(`/projects/${id}`, data);
    return response.data;
  },

  deleteProject: async (id: string): Promise<ApiResponse> => {
    const response = await api.delete(`/projects/${id}`);
    return response.data;
  },

  duplicateProject: async (id: string, name?: string): Promise<ApiResponse> => {
    const response = await api.post(`/projects/${id}/duplicate`, { name });
    return response.data;
  },

  getProjectHistory: async (
    id: string,
    params?: { page?: number; limit?: number }
  ): Promise<ApiResponse> => {
    const response = await api.get(`/projects/${id}/history`, { params });
    return response.data;
  },
};

// Templates API
export const templatesApi = {
  getTemplates: async (params?: {
    category?: string;
    framework?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse> => {
    const response = await api.get('/templates', { params });
    return response.data;
  },

  getTemplate: async (id: string): Promise<ApiResponse> => {
    const response = await api.get(`/templates/${id}`);
    return response.data;
  },

  getCategories: async (): Promise<ApiResponse> => {
    const response = await api.get('/templates/categories');
    return response.data;
  },

  useTemplate: async (
    id: string,
    projectData: {
      projectName?: string;
      projectDescription?: string;
    }
  ): Promise<ApiResponse> => {
    const response = await api.post(`/templates/${id}/use`, projectData);
    return response.data;
  },

  getMyTemplates: async (params?: {
    page?: number;
    limit?: number;
  }): Promise<ApiResponse> => {
    const response = await api.get('/templates/my/templates', { params });
    return response.data;
  },

  createTemplate: async (templateData: {
    name: string;
    description?: string;
    category: string;
    projectId: string;
    isPublic?: boolean;
  }): Promise<ApiResponse> => {
    const response = await api.post('/templates', templateData);
    return response.data;
  },
};

// File upload helper
export const uploadFile = async (
  endpoint: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<ApiResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const config: AxiosRequestConfig = {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  };

  if (onProgress) {
    config.onUploadProgress = (progressEvent) => {
      const progress = progressEvent.total
        ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
        : 0;
      onProgress(progress);
    };
  }

  const response = await api.post(endpoint, formData, config);
  return response.data;
};

// Export default API instance
export default api;