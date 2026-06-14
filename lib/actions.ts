'use server';

import { randomUUID } from 'crypto';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { changeRequests, users } from '@/lib/schema';
import { getUserId } from '@/lib/auth';
import { getLatestChangeRequest } from './data';
import { ChangeRequestFormState, LoginFormState } from './definitions';
import { createSession } from '@/lib/session';

const ChangeRequestSchema = z.object({
  description: z
    .string()
    .min(10, { message: 'Change description must be at least 10 characters long.' }),
  documentId: z.string(),
});

const LoginSchema = z.object({
  role: z.enum(['admin', 'sales'], { message: 'Please select a valid role.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

export async function createChangeRequest(
  prevState: ChangeRequestFormState,
  formData: FormData,
): Promise<ChangeRequestFormState> {
  const userId = await getUserId();
  if (!userId) {
    return { message: 'Authentication required.' };
  }

  const validatedFields = ChangeRequestSchema.safeParse({
    description: formData.get('description'),
    documentId: formData.get('documentId'),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid input. Please check your submission.',
    };
  }

  const { description, documentId } = validatedFields.data;

  const latestRequest = await getLatestChangeRequest(documentId, userId);
  if (latestRequest?.status === 'pending') {
    return { message: 'You already have a pending change request for this document.' };
  }

  try {
    await db.insert(changeRequests).values({
      id: randomUUID(),
      documentId,
      userId,
      description,
      status: 'pending',
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to submit change request.' };
  }

  revalidatePath(`/documents/${documentId}`);
  return { message: 'Change request submitted successfully!' };
}

export async function login(
  prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const validatedFields = LoginSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid input. Please check your submission.',
    };
  }

  const { role: selectedRole, email, password } = validatedFields.data;

  try {
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (!user) {
      return { message: 'Invalid email or password.' };
    }

    const passwordsMatch = await bcrypt.compare(password, user.password);

    if (!passwordsMatch) {
      return { message: 'Invalid email or password.' };
    }

    // Verify the selected role matches the user's actual role in the database
    if (user.role !== selectedRole) {
      return {
        errors: {
          role: [`This account does not have ${selectedRole} access.`],
        },
        message: 'Role mismatch. Please select the correct role for your account.',
      };
    }

    // createSession handles the redirect to /admin or /sales
    await createSession(user.id, user.role);

    return { message: 'Login successful!' };

  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'An unexpected error occurred. Please try again.' };
  }
}