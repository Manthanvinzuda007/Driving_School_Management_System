import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isMockMode } from '../../api/client';
import {
  fetchLearnerProfile,
  getDocumentFileUrl,
  saveEnrollmentSignature,
  updateLearnerProfile,
  uploadLearnerDocument,
} from '../../api/learnerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { SignaturePad } from '../../components/SignaturePad';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'application/pdf']);

export default function LearnerProfilePage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const profileQuery = useQuery({
    queryKey: ['learner', 'profile', learnerId],
    queryFn: () => fetchLearnerProfile(learnerId),
  });

  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [preferredTime, setPreferredTime] = useState('morning');
  const [womanInstructor, setWomanInstructor] = useState(false);
  const [docType, setDocType] = useState('Aadhaar Card');
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (profileQuery.data?.learner) {
      setAddress(profileQuery.data.learner.address ?? '');
      setLandmark(profileQuery.data.learner.landmark ?? '');
      setPreferredTime(profileQuery.data.learner.preferred_time ?? 'morning');
      setWomanInstructor(Boolean(profileQuery.data.learner.woman_instructor));
    }
  }, [profileQuery.data]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url); // FIXED: revoke object URL to avoid memory leak
      }
    };
  }, [previewDoc]);

  const updateMutation = useMutation({
    mutationFn: (payload) => updateLearnerProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Profile details saved.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not update profile.', 'error'),
  });

  const uploadMutation = useMutation({
    mutationFn: (payload) => uploadLearnerDocument(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Document uploaded.', 'success');
    },
    onError: (err) => showToast(err.message || 'Upload failed.', 'error'),
  });

  const signMutation = useMutation({
    mutationFn: (payload) => saveEnrollmentSignature(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Enrollment form signed.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not save signature.', 'error'),
  });

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!ALLOWED_MIME.has(file.type)) {
      showToast('Only JPG, PNG, or PDF files are allowed.', 'error');
      return;
    }
    if (file.size > MAX_BYTES) {
      showToast('File size must be 5 MB or less.', 'error');
      return;
    }
    const localPreview = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    setPreviewDoc({ name: file.name, url: localPreview, type: file.type });
    uploadMutation.mutate({
      learnerId,
      type: docType,
      filename: file.name,
      size_kb: Math.max(1, Math.round(file.size / 1024)),
      preview_url: localPreview,
      file,
    });
  };

  return (
    <LearnerLayout title="Profile">
      {profileQuery.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : profileQuery.isError ? (
        <ErrorState message={profileQuery.error?.message} onRetry={() => profileQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Profile, documents & enrollment
          </h1>

          <Card
            title={profileQuery.data.learner.name}
            subtitle={profileQuery.data.learner.mobile}
            icon="user"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate({
                  learnerId,
                  address,
                  landmark,
                  preferred_time: preferredTime,
                  woman_instructor: womanInstructor,
                });
              }}
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <InputField
                label="Pick-up address"
                maxLength={300} // FIXED: match backend LearnerPatch.address max_length=300
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <InputField
                label="Landmark"
                maxLength={200} // FIXED: match backend LearnerPatch.landmark max_length=200
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
              />
              <SelectField
                label="Preferred time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                options={[
                  { value: 'morning', label: 'Morning' },
                  { value: 'afternoon', label: 'Afternoon' },
                  { value: 'evening', label: 'Evening' },
                ]}
              />
              <div className="flex items-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
                <ToggleSwitch
                  checked={womanInstructor}
                  onChange={setWomanInstructor}
                  label="Prefer woman instructor"
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" variant="primary" loading={updateMutation.isPending}>
                  Save profile
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Documents (JPG, PNG, PDF · max 5 MB)" icon="file-text">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                <SelectField
                  label="Document type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  options={[
                    { value: 'Aadhaar Card', label: 'Aadhaar Card' },
                    { value: 'Passport Photo', label: 'Passport Photo' },
                    { value: "Learner's Licence", label: "Learner's Licence" },
                    { value: 'Address Proof', label: 'Address Proof' },
                  ]}
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="doc-upload"
                    className="text-[13px] font-semibold text-[var(--color-navy)]"
                  >
                    Choose file
                  </label>
                  <input
                    id="doc-upload"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileChange}
                    className="min-h-[44px] w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-2 text-[14px]"
                  />
                </div>
              </div>

              {previewDoc?.url ? (
                <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3">
                  <p className="mb-2 text-[13px] font-semibold text-[var(--color-navy)]">
                    Preview: {previewDoc.name}
                  </p>
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.name}
                    className="max-h-40 rounded border border-[var(--color-border)] object-contain"
                  />
                </div>
              ) : null}

              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {(profileQuery.data.learner.documents ?? []).map((doc) => (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[var(--color-navy)]">
                        {doc.type} · {doc.filename}
                      </p>
                      <p className="fg-tabular text-[13px] text-[var(--color-muted)]">
                        {doc.size_kb} KB · {doc.uploaded_at}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusChip
                        status={doc.verified ? 'done' : 'booked'}
                        label={doc.verified ? 'Verified' : 'Uploaded'}
                      />
                      {!isMockMode() ? (
                        <a
                          href={getDocumentFileUrl(learnerId, doc.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[13px] font-semibold text-[var(--color-navy)] underline"
                        >
                          Open
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card
            title="Enrollment signature"
            subtitle={
              profileQuery.data.enrollment?.signed_at
                ? `Signed on ${profileQuery.data.enrollment.signed_at.slice(0, 10)}`
                : 'Sign below to confirm FirstGear safety rules'
            }
            icon="edit"
            action={
              profileQuery.data.enrollment?.signed_at ? (
                <StatusChip status="done" label="Signed" />
              ) : (
                <StatusChip status="not_ready" label="Unsigned" />
              )
            }
          >
            {profileQuery.data.enrollment ? (
              <SignaturePad
                onSave={(dataUrl) =>
                  signMutation.mutate({
                    enrollmentId: profileQuery.data.enrollment.id,
                    signature_data: dataUrl,
                  })
                }
              />
            ) : (
              <p className="text-[15px] text-[var(--color-muted)]">No active enrollment found.</p>
            )}
          </Card>
        </div>
      )}
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
