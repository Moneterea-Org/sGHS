import { apiClient } from "./client";

export interface EmailTemplate {
  id: string;
  title: string;
  subject: string;
  content: string;
  description: string | null;
  templateType: string | null;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CreateEmailTemplateRequest {
  title: string;
  subject: string;
  content: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}

export interface UpdateEmailTemplateRequest {
  title?: string;
  subject?: string;
  content?: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}

export const emailTemplatesApi = {
  async getAll(): Promise<EmailTemplate[]> {
    const response = await apiClient.get<EmailTemplate[]>("/mail/templates");
    return response.data;
  },

  async getById(id: string): Promise<EmailTemplate> {
    const response = await apiClient.get<EmailTemplate>(`/mail/templates/${id}`);
    return response.data;
  },

  async create(data: CreateEmailTemplateRequest): Promise<EmailTemplate> {
    const response = await apiClient.post<EmailTemplate>("/mail/templates", data);
    return response.data;
  },

  async update(id: string, data: UpdateEmailTemplateRequest): Promise<EmailTemplate> {
    const response = await apiClient.patch<EmailTemplate>(`/mail/templates/${id}`, data);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/mail/templates/${id}`);
  },
};

