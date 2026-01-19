export interface StaffSession {
  id: string;
  email: string;
  fullName?: string | null;
  role: string;
  roleType: string;
}

export interface SessionCookie {
  staffId: string;
  expiresAt: number;
}
