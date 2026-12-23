'use client';

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { type FormEvent, useCallback, useState } from 'react';
import {
  ContactRequestSchema,
  extractDigits,
  isRealContactNumber,
  type Locale,
  SITE_PLACEHOLDER_CONFIG,
  type SiteSettings,
} from '@hungphu/shared';
import { PalmCornerAccent } from '@/src/components/PalmMotif';
import { TurnstileWidget } from '@/src/components/TurnstileWidget';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getPrivacyPath } from '@/src/i18n/routes';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

interface ContactFormViewProps {
  locale: Locale;
  settings: SiteSettings;
}

export function ContactFormView({ locale, settings }: ContactFormViewProps) {
  const dict = getDictionary(locale).contact;
  const companyName =
    locale === 'vi'
      ? SITE_PLACEHOLDER_CONFIG.companyNameVi
      : SITE_PLACEHOLDER_CONFIG.companyNameEn;
  const addressValue = locale === 'vi' ? settings.addressVi : settings.addressEn;
  const hoursValue =
    (locale === 'vi' ? settings.workingHoursVi : settings.workingHoursEn) || dict.hoursValue;
  const isRealHotline = isRealContactNumber(settings.hotline);
  const isRealZalo = isRealContactNumber(settings.zalo);
  const trimmedEmail = settings.email.trim();
  const trimmedMapUrl = settings.mapUrl?.trim() ?? '';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetNonce, setResetNonce] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);

    if (!consentAccepted) {
      setFieldErrors({ consentAccepted: dict.consentRequiredError });
      return;
    }

    if (!turnstileToken.trim()) {
      setFieldErrors({ turnstileToken: dict.turnstileRequiredError });
      return;
    }

    const parsed = ContactRequestSchema.safeParse({
      fullName,
      phone,
      email,
      subject,
      message,
      consentAccepted: true,
      website,
      turnstileToken,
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
      const response = await fetch(`${API_BASE_URL}/contacts`, {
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
        setSubmitError(rawMessage || dict.turnstileRequiredError);
        setResetNonce((prev) => prev + 1);
        return;
      }

      setSuccessMessage(
        typeof payload.message === 'string' && payload.message.trim()
          ? payload.message
          : dict.successTitle
      );
      setFullName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      setWebsite('');
      setConsentAccepted(false);
      setResetNonce((prev) => prev + 1);
    } catch {
      setSubmitError(
        locale === 'vi'
          ? 'Không thể kết nối máy chủ liên hệ lúc này. Vui lòng thử lại sau.'
          : 'Unable to reach the contact server right now. Please try again shortly.'
      );
      setResetNonce((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative overflow-hidden">
      <PalmCornerAccent position="top-right" tone="emerald" size="lg" />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-3 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="max-w-2xl">
          <div className="mb-3 h-1 w-12 rounded-full bg-gradient-to-r from-brand-accent to-brand-leaf" aria-hidden="true" />
          <h1 className="break-words text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
            {dict.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-text-main/80 sm:text-base">
            {dict.subtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-12 lg:items-stretch">
          <aside className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-brand-primary via-brand-primary to-brand-leaf p-5 text-white shadow-md sm:p-7 lg:col-span-5">
            <PalmCornerAccent position="bottom-right" tone="light" size="md" />
            <div className="relative z-10 mb-5 overflow-hidden rounded-xl border border-white/15 bg-black/15">
              <div className="relative aspect-[16/9] w-full">
                <Image
                  src="/images/contact-welcome.jpg"
                  alt={companyName}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brand-primary/65 via-transparent to-transparent"
                  aria-hidden="true"
                />
              </div>
            </div>
            <div className="relative z-10 flex flex-1 flex-col">
              <h2 className="text-xl font-bold tracking-tight">{dict.infoTitle}</h2>
              <p className="mt-1.5 text-sm text-brand-gold-soft">{companyName}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-white/85">{dict.infoSubtitle}</p>

          <ul className="mt-6 space-y-4 border-t border-white/15 pt-6 text-sm">
            <li className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-accent">
                <Phone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-white/80">{dict.hotlineLabel}</span>
                <div className="mt-0.5 font-semibold text-white">
                  {isRealHotline ? (
                    <a
                      href={`tel:${extractDigits(settings.hotline)}`}
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    >
                      {settings.hotline}
                    </a>
                  ) : (
                    <span className="font-normal italic text-white/85">{dict.updatingLabel}</span>
                  )}
                </div>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-accent">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-white/80">{dict.zaloLabel}</span>
                <div className="mt-0.5 font-semibold text-white">
                  {isRealZalo ? (
                    <a
                      href={`https://zalo.me/${extractDigits(settings.zalo)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    >
                      {settings.zalo}
                    </a>
                  ) : (
                    <span className="font-normal italic text-white/85">{dict.updatingLabel}</span>
                  )}
                </div>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-accent">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-white/80">{dict.emailLabel}</span>
                <div className="mt-0.5 break-all font-semibold text-white">
                  {trimmedEmail ? (
                    <a
                      href={`mailto:${trimmedEmail}`}
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    >
                      {trimmedEmail}
                    </a>
                  ) : (
                    <span className="font-normal italic text-white/85">{dict.updatingLabel}</span>
                  )}
                </div>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-accent">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-white/80">{dict.addressLabel}</span>
                <div className="mt-0.5 font-medium text-white/95">
                  <p>{addressValue}</p>
                  {trimmedMapUrl ? (
                    <a
                      href={trimmedMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-brand-accent underline underline-offset-4 hover:text-white"
                    >
                      {dict.viewMapLabel}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-accent">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-white/80">{dict.hoursLabel}</span>
                <div className="mt-0.5 font-medium text-white/95">{hoursValue}</div>
              </div>
            </li>
          </ul>

          <div className="mt-auto pt-7">
            <div className="rounded-xl border border-white/15 bg-white/8 p-4 text-xs leading-relaxed text-white/85">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
                <div>
                  <p>{dict.privacyCommitment}</p>
                  <Link
                    href={getPrivacyPath(locale)}
                    className="mt-2 inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4 hover:text-white/85"
                  >
                    {dict.privacyLinkLabel}
                  </Link>
                </div>
              </div>
            </div>
          </div>
          </div>
        </aside>

        <section className="flex min-w-0 flex-col rounded-2xl border border-brand-primary/15 bg-surface p-4 shadow-sm sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-bold text-brand-primary">{dict.formTitle}</h2>

          {successMessage ? (
            <div
              role="status"
              className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-brand-primary"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{dict.successTitle}</p>
                <p className="mt-1 text-text-main/85">{successMessage}</p>
              </div>
            </div>
          ) : null}

          {submitError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{submitError}</p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 flex flex-1 flex-col gap-5" noValidate>
            {/* Trường honeypot ẩn chống bot tự động */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-fullName"
                  className="block text-sm font-medium text-text-main"
                >
                  {dict.fullNameLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="contact-fullName"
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
                <label htmlFor="contact-phone" className="block text-sm font-medium text-text-main">
                  {dict.phoneLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="contact-phone"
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
                <label htmlFor="contact-email" className="block text-sm font-medium text-text-main">
                  {dict.emailInputLabel}
                </label>
                <input
                  id="contact-email"
                  type="email"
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
                <label
                  htmlFor="contact-subject"
                  className="block text-sm font-medium text-text-main"
                >
                  {dict.subjectLabel} <span className="text-red-700">*</span>
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder={dict.subjectPlaceholder}
                  aria-invalid={Boolean(fieldErrors.subject)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
                />
                {fieldErrors.subject ? (
                  <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.subject}</p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="contact-message"
                  className="block text-sm font-medium text-text-main"
                >
                  {dict.messageLabel} <span className="text-red-700">*</span>
                </label>
                <span className="text-xs text-text-main/80">{message.length}/2000</span>
              </div>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={dict.messagePlaceholder}
                aria-invalid={Boolean(fieldErrors.message)}
                className="mt-1.5 min-h-[120px] w-full flex-1 resize-y rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-3 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-2 focus:outline-offset-0 focus:outline-brand-primary/40"
              />
              {fieldErrors.message ? (
                <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.message}</p>
              ) : null}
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
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-brand-primary/12 bg-surface-soft/50 p-3.5 text-sm leading-relaxed text-text-main">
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
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-brand-primary"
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

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>{submitting ? dict.submittingButton : dict.submitButton}</span>
            </button>
          </form>
        </section>
      </div>
      </div>
    </main>
  );
}
