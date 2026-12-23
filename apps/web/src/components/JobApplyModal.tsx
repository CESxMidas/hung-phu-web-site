'use client';

import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  CreateJobApplicationRequestSchema,
  type JobPosting,
  type Locale,
} from '@hungphu/shared';
import { TurnstileWidget } from '@/src/components/TurnstileWidget';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getPrivacyPath } from '@/src/i18n/routes';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

const MAX_CV_BYTES = 5 * 1024 * 1024;
const ALLOWED_CV_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);

interface JobApplyModalProps {
  job: JobPosting;
  locale: Locale;
  onClose: () => void;
}

export function JobApplyModal({ job, locale, onClose }: JobApplyModalProps) {
  const dict = getDictionary(locale).careers;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [cvFileUrl, setCvFileUrl] = useState('');
  const [cvFileName, setCvFileName] = useState('');
  const [cvLinkUrl, setCvLinkUrl] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [website, setWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetNonce, setResetNonce] = useState(0);

  const [uploadingCv, setUploadingCv] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
    if (token) {
      setFieldErrors((prev) => {
        if (!prev.turnstileToken) {
          return prev;
        }
        const next = { ...prev };
        delete next.turnstileToken;
        return next;
      });
    }
  }, []);

  const jobTitle = locale === 'vi' ? job.titleVi : job.titleEn;
  const departmentName = locale === 'vi' ? job.departmentVi : job.departmentEn;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setUploadError(null);
    const lowerName = file.name.toLowerCase();
    const dotIndex = lowerName.lastIndexOf('.');
    const ext = dotIndex >= 0 ? lowerName.slice(dotIndex) : '';

    if (!ALLOWED_CV_EXTENSIONS.has(ext)) {
      setUploadError(
        locale === 'vi'
          ? 'Chỉ hỗ trợ tệp CV định dạng .pdf, .doc hoặc .docx.'
          : 'Only .pdf, .doc, or .docx CV files are supported.'
      );
      return;
    }

    if (file.size > MAX_CV_BYTES) {
      setUploadError(
        locale === 'vi'
          ? 'Kích thước tệp CV tối đa 5MB.'
          : 'CV file size must not exceed 5MB.'
      );
      return;
    }

    setUploadingCv(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/careers/upload-cv`, {
        method: 'POST',
        body: formData,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        cvFileUrl?: string;
        cvFileName?: string;
        message?: string | string[];
      };

      if (response.status === 503) {
        setUploadError(dict.cvUploadUnavailable);
        return;
      }

      if (!response.ok || !payload.cvFileUrl) {
        const msg = Array.isArray(payload.message) ? payload.message[0] : payload.message;
        setUploadError(msg || dict.cvUploadUnavailable);
        return;
      }

      setCvFileUrl(payload.cvFileUrl);
      setCvFileName(payload.cvFileName || file.name);
      setFieldErrors((prev) => {
        if (!prev.cvLinkUrl) {
          return prev;
        }
        const next = { ...prev };
        delete next.cvLinkUrl;
        return next;
      });
    } catch {
      setUploadError(dict.cvUploadUnavailable);
    } finally {
      setUploadingCv(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!job) {
      return;
    }

    setSubmitError(null);

    if (!consentAccepted) {
      setFieldErrors({ consentAccepted: dict.consentRequiredError });
      return;
    }

    if (!turnstileToken.trim()) {
      setFieldErrors({ turnstileToken: dict.turnstileRequiredError });
      return;
    }

    const parsed = CreateJobApplicationRequestSchema.safeParse({
      jobId: job.id,
      fullName,
      phone,
      email,
      dateOfBirth: dateOfBirth || null,
      coverNote,
      cvFileUrl,
      cvFileName,
      cvLinkUrl,
      consentAccepted: true,
      turnstileToken,
      website,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/careers/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string | string[];
      };

      if (response.status === 429) {
        setSubmitError(dict.rateLimitError);
        setResetNonce((prev) => prev + 1);
        return;
      }

      if (!response.ok) {
        const rawMessage = Array.isArray(payload.message)
          ? payload.message[0]
          : payload.message;
        setSubmitError(rawMessage || dict.cvMissingError);
        setResetNonce((prev) => prev + 1);
        return;
      }

      setSuccessMessage(
        typeof payload.message === 'string' && payload.message.trim()
          ? payload.message
          : dict.successTitle
      );
    } catch {
      setSubmitError(
        locale === 'vi'
          ? 'Không thể kết nối máy chủ tuyển dụng lúc này. Vui lòng thử lại sau.'
          : 'Unable to reach the recruitment server right now. Please try again shortly.'
      );
      setResetNonce((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-primary/15 bg-surface p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/12 pb-4">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-brand-accent px-3 py-0.5 text-xs font-semibold text-brand-primary">
              {departmentName}
            </span>
            <h2
              id="apply-modal-title"
              className="mt-2 break-words text-xl font-bold text-brand-primary sm:text-2xl"
            >
              {dict.modalTitlePrefix} {jobTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-text-main/75 sm:text-sm">
              {dict.modalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={dict.closeModalLabel}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 bg-surface-soft/70 text-text-main transition-colors hover:bg-surface-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {successMessage ? (
          <div className="py-8 text-center">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-brand-primary">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-brand-primary">{dict.successTitle}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-main/85">
              {successMessage}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              {dict.successButton}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {/* Trường honeypot ẩn chống bot tự động */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="apply-website">Website</label>
              <input
                id="apply-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{submitError}</p>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="apply-fullName" className="block text-sm font-medium text-text-main">
                  {dict.fullNameLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="apply-fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder={dict.fullNamePlaceholder}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.fullName ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.fullName}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="apply-phone" className="block text-sm font-medium text-text-main">
                  {dict.phoneLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="apply-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder={dict.phonePlaceholder}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.phone ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.phone}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="apply-email" className="block text-sm font-medium text-text-main">
                  {dict.emailLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="apply-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={dict.emailPlaceholder}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.email}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="apply-dob" className="block text-sm font-medium text-text-main">
                  {dict.dobLabel}
                </label>
                <input
                  id="apply-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(event) => setDateOfBirth(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.dateOfBirth ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.dateOfBirth}</p>
                ) : null}
              </div>
            </div>

            {/* Khối đính kèm CV (bắt buộc tệp CV hoặc Link CV) */}
            <div className="rounded-xl border border-brand-primary/18 bg-surface-soft/55 p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-brand-primary">
                  {dict.cvSectionTitle} <span className="text-red-700">*</span>
                </p>
                <p className="mt-0.5 text-xs text-text-main/75">{dict.cvSectionHint}</p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {cvFileUrl ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-primary/25 bg-surface px-3.5 py-2.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2 text-brand-primary">
                      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium">{cvFileName || 'CV'}</span>
                      <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                        {dict.cvUploadedBadge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCvFileUrl('');
                        setCvFileName('');
                      }}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.cvRemoveButton}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingCv}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-primary/35 bg-surface px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploadingCv ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{uploadingCv ? dict.cvUploadingButton : dict.cvUploadButton}</span>
                  </button>
                )}

                {uploadError ? (
                  <p className="mt-1.5 text-xs font-medium text-amber-800">{uploadError}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="apply-cvLink" className="block text-xs font-semibold text-text-main/85">
                  {dict.cvLinkLabel}
                </label>
                <input
                  id="apply-cvLink"
                  type="url"
                  value={cvLinkUrl}
                  onChange={(event) => {
                    setCvLinkUrl(event.target.value);
                    if (event.target.value.trim()) {
                      setFieldErrors((prev) => {
                        if (!prev.cvLinkUrl) {
                          return prev;
                        }
                        const next = { ...prev };
                        delete next.cvLinkUrl;
                        return next;
                      });
                    }
                  }}
                  placeholder={dict.cvLinkPlaceholder}
                  aria-invalid={Boolean(fieldErrors.cvLinkUrl)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.cvLinkUrl ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.cvLinkUrl}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="apply-coverNote" className="block text-sm font-medium text-text-main">
                {dict.coverNoteLabel}
              </label>
              <textarea
                id="apply-coverNote"
                rows={3}
                value={coverNote}
                onChange={(event) => setCoverNote(event.target.value)}
                placeholder={dict.coverNotePlaceholder}
                className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-text-main/80">
                {dict.turnstileLabel} <span className="text-red-700">*</span>
              </span>
              <TurnstileWidget
                locale={locale}
                resetNonce={resetNonce}
                onTokenChange={handleTurnstileToken}
              />
              {fieldErrors.turnstileToken ? (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {fieldErrors.turnstileToken}
                </p>
              ) : null}
            </div>

            <div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-brand-primary/12 bg-surface-soft/50 p-3 text-xs leading-relaxed text-text-main sm:text-sm">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(event) => {
                    setConsentAccepted(event.target.checked);
                    if (event.target.checked) {
                      setFieldErrors((prev) => {
                        if (!prev.consentAccepted) {
                          return prev;
                        }
                        const next = { ...prev };
                        delete next.consentAccepted;
                        return next;
                      });
                    }
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-primary"
                />
                <span>
                  {dict.consentPrefix}
                  <Link
                    href={getPrivacyPath(locale)}
                    className="font-semibold text-brand-secondary underline underline-offset-2 hover:text-brand-primary"
                  >
                    {dict.consentLinkText}
                  </Link>
                  {dict.consentSuffix}
                </span>
              </label>
              {fieldErrors.consentAccepted ? (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {fieldErrors.consentAccepted}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-brand-primary/12 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 bg-surface px-5 text-sm font-semibold text-text-main transition-colors hover:bg-surface-soft"
              >
                {dict.successButton}
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingCv}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                <span>{submitting ? dict.submittingButton : dict.submitButton}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
