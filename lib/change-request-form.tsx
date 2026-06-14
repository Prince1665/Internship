'use client';

import { useActionState } from 'react';
import { createChangeRequest } from '@/lib/actions';
import { ChangeRequestFormState } from '@/lib/definitions';

export function ChangeRequestForm({ documentId }: { documentId: string }) {
  const initialState: ChangeRequestFormState = undefined;
  const [state, formAction, isPending] = useActionState(createChangeRequest, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <h3 className="text-lg font-semibold">Request a Change</h3>
      <input type="hidden" name="documentId" value={documentId} />
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          Describe the change you are requesting:
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          required
          minLength={10}
        />
        {state?.errors?.description && (
          <p className="mt-2 text-sm text-red-600">{state.errors.description.join(', ')}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
      >
        {isPending ? 'Submitting...' : 'Submit Request'}
      </button>

      {state?.message && !state.errors && (
        <p className="mt-2 text-sm text-green-600">{state.message}</p>
      )}
      {state?.message && state.errors && (
        <p className="mt-2 text-sm text-red-600">{state.message}</p>
      )}
    </form>
  );
}