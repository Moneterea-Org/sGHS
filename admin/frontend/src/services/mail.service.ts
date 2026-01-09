import api from "@/lib/axios";

export interface EmailTemplateResponse {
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

export interface CreateEmailTemplateDto {
  title: string;
  subject: string;
  content: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}

export interface UpdateEmailTemplateDto {
  title?: string;
  subject?: string;
  content?: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}

export const mailService = {
  // Get all email templates
  getAll: async (): Promise<EmailTemplateResponse[]> => {
    const { data } = await api.get<EmailTemplateResponse[]>("/mail/templates");
    return Array.isArray(data) ? data : [];
  },

  // Get email template by ID
  getById: async (id: string): Promise<EmailTemplateResponse> => {
    const { data } = await api.get<EmailTemplateResponse>(
      `/mail/templates/${id}`,
    );
    return data;
  },

  // Create email template
  create: async (
    dto: CreateEmailTemplateDto,
  ): Promise<EmailTemplateResponse> => {
    const { data } = await api.post<EmailTemplateResponse>(
      "/mail/templates",
      dto,
    );
    return data;
  },

  // Update email template
  update: async (
    id: string,
    dto: UpdateEmailTemplateDto,
  ): Promise<EmailTemplateResponse> => {
    const { data } = await api.patch<EmailTemplateResponse>(
      `/mail/templates/${id}`,
      dto,
    );
    return data;
  },

  // Delete email template
  delete: async (id: string): Promise<void> => {
    await api.delete(`/mail/templates/${id}`);
  },
};
