import { getUserId } from '@/lib/auth';
import { getLatestChangeRequest } from '@/lib/data';
import { ChangeRequestForm } from './change-request-form';

function StatusBadge({ status }: { status: 'pending' | 'accepted' | 'rejected' }) {
  const statusStyles = {
    pending: 'bg-yellow-100 text-yellow-800',
    accepted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };
  const statusText = {
    pending: 'Pending',
    accepted: 'Accepted',
    rejected: 'Rejected',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-sm font-medium ${statusStyles[status]}`}
    >
      {statusText[status]}
    </span>
  );
}

export async function ChangeRequestStatus({ documentId }: { documentId: string }) {
  const userId = await getUserId();
  if (!userId) {
    // Or render a login prompt for the salesperson
    return null;
  }

  const latestRequest = await getLatestChangeRequest(documentId, userId);

  // A new request can be submitted if there's no previous one, or if the last one was rejected.
  const canSubmitNewRequest = !latestRequest || latestRequest.status === 'rejected';

  return (
    <div className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <div className="space-y-4">
        {latestRequest && (
          <div>
            <h3 className="text-lg font-semibold">Your Latest Change Request</h3>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-sm text-gray-600">Status:</p>
              <StatusBadge status={latestRequest.status} />
            </div>
            <p className="mt-2 text-sm text-gray-500 italic">"{latestRequest.description}"</p>
          </div>
        )}

        {canSubmitNewRequest && (
          <>
            {latestRequest && <hr className="my-6" />}
            <ChangeRequestForm documentId={documentId} />
          </>
        )}

        {latestRequest?.status === 'accepted' && (
          <p className="mt-4 text-sm text-green-700">
            Your change request has been accepted.
          </p>
        )}
        {latestRequest?.status === 'pending' && (
          <p className="mt-4 text-sm text-yellow-700">
            Your request is being reviewed. You can submit another request if this one is rejected.
          </p>
        )}
      </div>
    </div>
  );
}