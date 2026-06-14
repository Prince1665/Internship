"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { signOut } from 'next-auth/react';

export type UserRole = 'ADMIN' | 'SALES' | 'KAM';
export type DocumentStatus = 'Active' | 'Under Review' | 'Revised';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Processed';
export type ReadAccessStatus = 'pending' | 'approved' | 'rejected';

export interface Document {
  id: string;
  accountName: string;
  specifier: string;
  sku: string;
  date: string;
  status: DocumentStatus;
  icon: 'file' | 'spreadsheet' | 'presentation' | 'image' | 'csv';
  fileName?: string;
  mimeType?: string;
  uploadedBy?: string;
  notes?: string;
}

export interface ModificationRequest {
  id: string;
  documentId?: string;
  date: string;
  employee: string;
  account: string;
  requestDetails: string;
  status: RequestStatus;
}

export interface ReadAccessRequest {
  id: string;
  documentId: string;
  requestedBy: string;
  requestedAt: string;
  status: ReadAccessStatus;
}

interface AppContextType {
  currentUserRole: UserRole | null;
  setCurrentUserRole: (role: UserRole) => void;
  documents: Document[];
  modificationRequests: ModificationRequest[];
  readAccessRequests: ReadAccessRequest[];
  addModificationRequest: (request: ModificationRequest) => void;
  addDocument: (formData: FormData) => Promise<Document>;
  addReadAccessRequest: (req: ReadAccessRequest) => Promise<void>;
  updateReadAccessRequest: (id: string, status: ReadAccessStatus) => Promise<void>;
  deleteReadAccessRequest: (id: string) => Promise<void>;
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // null = not yet resolved from session (avoids defaulting to ADMIN)
  const [currentUserRole, setCurrentUserRole] = useState<UserRole | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [modificationRequests, setModificationRequests] = useState<ModificationRequest[]>([]);
  const [readAccessRequests, setReadAccessRequests] = useState<ReadAccessRequest[]>([]);
  const registeredSessionTokenRef = useRef<string | null>(null);

  const { data: session, status } = useSession();

  // Sync role from session whenever session changes
  useEffect(() => {
    if (status === 'authenticated' && (session?.user as any)?.role) {
      setCurrentUserRole((session.user as any).role as UserRole);
    }
    if (status === 'unauthenticated') {
      setCurrentUserRole(null);
    }
  }, [status, session]);

  // Load data only when authenticated
  useEffect(() => {
    if (status !== 'authenticated') return;

    let isMounted = true;

    const loadData = async () => {
      try {
        const [docsRes, reqRes, readReqRes] = await Promise.all([
          fetch('/api/documents', { cache: 'no-store' }),
          fetch('/api/requests', { cache: 'no-store' }),
          fetch('/api/read-requests', { cache: 'no-store' }),
        ]);

        if (docsRes.ok && isMounted) {
          setDocuments((await docsRes.json()) as Document[]);
        }
        if (reqRes.ok && isMounted) {
          setModificationRequests((await reqRes.json()) as ModificationRequest[]);
        }
        if (readReqRes.ok && isMounted) {
          setReadAccessRequests((await readReqRes.json()) as ReadAccessRequest[]);
        }
      } catch {
        // Keep current state
      }
    };

    loadData();
    return () => { isMounted = false; };
  }, [status]);

  // Session heartbeat / registration
  useEffect(() => {
    const sessionToken = (session?.user as any)?.sessionToken;
    const userId = (session?.user as any)?.id;

    if (!sessionToken || !userId) return;

    let isActive = true;
    let interval: number;

    const manageSession = async () => {
      if (registeredSessionTokenRef.current !== sessionToken) {
        try {
          await fetch('/api/auth/session-record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: sessionToken, userId }),
          });
          registeredSessionTokenRef.current = sessionToken;
        } catch {}
      }

      const checkSession = async () => {
        try {
          const response = await fetch(`/api/auth/session-record?token=${encodeURIComponent(sessionToken)}`, {
            cache: 'no-store',
          });
          if (!response.ok) {
            if (isActive) await signOut({ callbackUrl: '/login' });
            return;
          }
          const payload = (await response.json()) as { active?: boolean };
          if (!payload.active && isActive) await signOut({ callbackUrl: '/login' });
        } catch {}
      };

      if (!isActive) return;
      await checkSession();
      if (!isActive) return;
      interval = window.setInterval(checkSession, 60 * 1000);
    };

    manageSession();

    return () => {
      isActive = false;
      if (interval) window.clearInterval(interval);
    };
  }, [(session?.user as any)?.sessionToken, (session?.user as any)?.id]);

  const addModificationRequest = async (request: ModificationRequest) => {
    try {
      await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      setModificationRequests((prev) => [request, ...prev]);
    } catch {
      setModificationRequests((prev) => [request, ...prev]);
    }
  };

  const addDocument = async (formData: FormData) => {
    const response = await fetch('/api/documents', { method: 'POST', body: formData });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(error?.error ?? 'Unable to upload document.');
    }
    const document = (await response.json()) as Document;
    setDocuments((prev) => [document, ...prev]);
    return document;
  };

  const addReadAccessRequest = async (req: ReadAccessRequest) => {
    const response = await fetch('/api/read-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error ?? 'Unable to send request.');
    }
    setReadAccessRequests((prev) => [req, ...prev]);
  };

  const updateReadAccessRequest = async (id: string, status: ReadAccessStatus) => {
    const response = await fetch(`/api/read-requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error ?? 'Unable to update request.');
    }
    setReadAccessRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const deleteReadAccessRequest = async (id: string) => {
    const response = await fetch(`/api/read-requests/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error ?? 'Unable to delete request.');
    }
    setReadAccessRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const updateDocument = async (id: string, updates: Partial<Document>) => {
    const response = await fetch(`/api/documents/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error ?? 'Unable to update document.');
    }
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
  };

  return (
    <AppContext.Provider
      value={{
        currentUserRole,
        setCurrentUserRole,
        documents,
        modificationRequests,
        readAccessRequests,
        addModificationRequest,
        addDocument,
        addReadAccessRequest,
        updateReadAccessRequest,
        deleteReadAccessRequest,
        updateDocument,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
