export type ChangeRequest = {
  id: string;
  documentId: string;
  userId: string;
  description: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
};

export type ChangeRequestFormState = {
  errors?: {
    description?: string[];
  };
  message?: string;
} | undefined;

export type SessionPayload = {
  userId: string;
  role: string;
  expiresAt: Date;
};

export type LoginFormState = {
  errors?: {
    role?: string[];
    email?: string[];
    password?: string[];
  };
  message?: string;
} | undefined;