'use client';

import { ExternalLink, FileCheck2, Globe, Loader2, MapPin, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  UpdateSiteSettingsRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { FormSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function AdminSettingsPage() {
  usePageTitle('Cài đặt thông tin');
  const router = useRouter();
  const { user } = useAdminSession();
  const isAdmin = user.role === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [hotline, setHotline] = useState<string>(DEFAULT_SITE_SETTINGS.hotline);
  const [zalo, setZalo] = useState<string>(DEFAULT_SITE_SETTINGS.zalo);
  const [email, setEmail] = useState<string>(DEFAULT_SITE_SETTINGS.email);
  const [addressVi, setAddressVi] = useState<string>(DEFAULT_SITE_SETTINGS.addressVi);
  const [addressEn, setAddressEn] = useState<string>(DEFAULT_SITE_SETTINGS.addressEn);
  const [mapUrl, setMapUrl] = useState<string>(DEFAULT_SITE_SETTINGS.mapUrl ?? '');
  const [workingHoursVi, setWorkingHoursVi] = useState<string>(
    DEFAULT_SITE_SETTINGS.workingHoursVi ?? ''
  );
  const [workingHoursEn, setWorkingHoursEn] = useState<string>(
    DEFAULT_SITE_SETTINGS.workingHoursEn ?? ''
  );
  const [taxCode, setTaxCode] = useState<string>(DEFAULT_SITE_SETTINGS.taxCode ?? '1301037083');
  const [businessLicenseVi, setBusinessLicenseVi] = useState<string>(
    DEFAULT_SITE_SETTINGS.businessLicenseVi ?? ''
  );
  const [businessLicenseEn, setBusinessLicenseEn] = useState<string>(
    DEFAULT_SITE_SETTINGS.businessLicenseEn ?? ''
  );
  const [registeredAddressVi, setRegisteredAddressVi] = useState<string>(
    DEFAULT_SITE_SETTINGS.registeredAddressVi ?? ''
  );
  const [registeredAddressEn, setRegisteredAddressEn] = useState<string>(
    DEFAULT_SITE_SETTINGS.registeredAddressEn ?? ''
  );
  const [facebookUrl, setFacebookUrl] = useState<string>(DEFAULT_SITE_SETTINGS.facebookUrl ?? '');
  const [hotelWebsiteUrl, setHotelWebsiteUrl] = useState<string>(
    DEFAULT_SITE_SETTINGS.hotelWebsiteUrl ?? ''
  );

  useEffect(() => {
    if (!isAdmin) {
      toast.error('Chỉ Quản trị viên (ADMIN) mới có quyền thay đổi cài đặt thông tin.');
      router.replace('/dashboard');
      return;
    }

    let active = true;
    async function loadSettings(): Promise<void> {
      try {
        const data = await apiFetch<SiteSettings>('/settings');
        if (!active) {
          return;
        }
        setHotline(data.hotline);
        setZalo(data.zalo);
        setEmail(data.email ?? '');
        setAddressVi(data.addressVi);
        setAddressEn(data.addressEn);
        setMapUrl(data.mapUrl ?? '');
        setWorkingHoursVi(data.workingHoursVi ?? '');
        setWorkingHoursEn(data.workingHoursEn ?? '');
        setTaxCode(data.taxCode ?? DEFAULT_SITE_SETTINGS.taxCode ?? '1301037083');
        setBusinessLicenseVi(data.businessLicenseVi ?? '');
        setBusinessLicenseEn(data.businessLicenseEn ?? '');
        setRegisteredAddressVi(data.registeredAddressVi ?? '');
        setRegisteredAddressEn(data.registeredAddressEn ?? '');
        setFacebookUrl(data.facebookUrl ?? '');
        setHotelWebsiteUrl(data.hotelWebsiteUrl ?? '');
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof ApiError ? error.message : 'Không thể tải cấu hình website.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadSettings();
    return () => {
      active = false;
    };
  }, [isAdmin, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = UpdateSiteSettingsRequestSchema.safeParse({
      hotline,
      zalo,
      email,
      addressVi,
      addressEn,
      mapUrl: mapUrl.trim() || '',
      workingHoursVi: workingHoursVi.trim() || null,
      workingHoursEn: workingHoursEn.trim() || null,
      taxCode: taxCode.trim() || null,
      businessLicenseVi: businessLicenseVi.trim() || null,
      businessLicenseEn: businessLicenseEn.trim() || null,
      registeredAddressVi: registeredAddressVi.trim() || null,
      registeredAddressEn: registeredAddressEn.trim() || null,
      facebookUrl: facebookUrl.trim() || '',
      hotelWebsiteUrl: hotelWebsiteUrl.trim() || '',
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin cài đặt chưa hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<SiteSettings>('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setHotline(updated.hotline);
      setZalo(updated.zalo);
      setEmail(updated.email ?? '');
      setAddressVi(updated.addressVi);
      setAddressEn(updated.addressEn);
      setMapUrl(updated.mapUrl ?? '');
      setWorkingHoursVi(updated.workingHoursVi ?? '');
      setWorkingHoursEn(updated.workingHoursEn ?? '');
      setTaxCode(updated.taxCode ?? DEFAULT_SITE_SETTINGS.taxCode ?? '1301037083');
      setBusinessLicenseVi(updated.businessLicenseVi ?? '');
      setBusinessLicenseEn(updated.businessLicenseEn ?? '');
      setRegisteredAddressVi(updated.registeredAddressVi ?? '');
      setRegisteredAddressEn(updated.registeredAddressEn ?? '');
      setFacebookUrl(updated.facebookUrl ?? '');
      setHotelWebsiteUrl(updated.hotelWebsiteUrl ?? '');
      toast.success('Đã lưu cài đặt thông tin và đồng bộ lên website.');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể lưu cài đặt.');
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return null;
  }

  const canOpenMap = /^https?:\/\/.+/i.test(mapUrl.trim());

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-brand-primary">Cài đặt thông tin</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Quản lý Hotline, Zalo, Email, địa chỉ song ngữ, Google Maps và liên kết ngoài hiển thị ở
          Footer, nút Zalo nổi và trang Liên hệ.
        </p>
      </header>

      {loading ? (
        <FormSkeleton fields={8} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-brand-primary/10 pb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-brand-primary">
                  Thông tin liên hệ &amp; Địa điểm
                </h2>
                <p className="text-xs text-text-main/65">
                  Thay đổi sẽ tự động cập nhật realtime lên website công khai.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-hotline" className="block text-sm font-medium text-text-main">
                  Hotline
                </label>
                <input
                  id="settings-hotline"
                  type="text"
                  required
                  value={hotline}
                  onChange={(event) => setHotline(event.target.value)}
                  placeholder="0xxx xxx xxx"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="settings-zalo" className="block text-sm font-medium text-text-main">
                  Số Zalo
                </label>
                <input
                  id="settings-zalo"
                  type="text"
                  required
                  value={zalo}
                  onChange={(event) => setZalo(event.target.value)}
                  placeholder="0xxx xxx xxx"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
                <p className="mt-1 text-xs text-text-main/60">
                  Khi nhập số thật (&ge; 8 số, không chứa &ldquo;x&rdquo;), nút Zalo nổi sẽ mở
                  zalo.me tự động.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-sm font-medium text-text-main">
                Email liên hệ
              </label>
              <input
                id="settings-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="contact@hungphu.vn"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              <p className="mt-1 text-xs text-text-main/60">
                Nếu để trống, website sẽ hiển thị &ldquo;Đang cập nhật&rdquo; / &ldquo;Updating&rdquo;.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-addressVi"
                  className="block text-sm font-medium text-text-main"
                >
                  Địa chỉ (Tiếng Việt)
                </label>
                <textarea
                  id="settings-addressVi"
                  rows={2}
                  required
                  value={addressVi}
                  onChange={(event) => setAddressVi(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-addressEn"
                  className="block text-sm font-medium text-text-main"
                >
                  Địa chỉ (Tiếng Anh)
                </label>
                <textarea
                  id="settings-addressEn"
                  rows={2}
                  required
                  value={addressEn}
                  onChange={(event) => setAddressEn(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="settings-mapUrl" className="block text-sm font-medium text-text-main">
                  Link Google Maps chỉ đường
                </label>
                {canOpenMap ? (
                  <a
                    href={mapUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-brand-secondary hover:bg-surface-soft hover:underline"
                  >
                    <span>Mở thử bản đồ</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
              <input
                id="settings-mapUrl"
                type="url"
                value={mapUrl}
                onChange={(event) => setMapUrl(event.target.value)}
                placeholder="https://www.google.com/maps?..."
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-hoursVi"
                    className="block text-sm font-medium text-text-main"
                  >
                    Giờ làm việc văn phòng (Tiếng Việt)
                  </label>
                  <input
                    id="settings-hoursVi"
                    type="text"
                    value={workingHoursVi}
                    onChange={(event) => setWorkingHoursVi(event.target.value)}
                    placeholder="08:00 – 17:00 (Thứ 2 – Thứ 7)"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-hoursEn"
                    className="block text-sm font-medium text-text-main"
                  >
                    Giờ làm việc văn phòng (Tiếng Anh)
                  </label>
                  <input
                    id="settings-hoursEn"
                    type="text"
                    value={workingHoursEn}
                    onChange={(event) => setWorkingHoursEn(event.target.value)}
                    placeholder="08:00 – 17:00 (Mon – Sat)"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-text-main/60">
                Đây là giờ làm việc văn phòng công ty (08:00 – 17:00). Giờ mở cửa riêng của từng
                đơn vị Hệ sinh thái (08:00 – 22:00) được quản lý trong mục Hệ sinh thái.
              </p>
            </div>
          </section>

          <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-brand-primary/10 pb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-brand-primary">Thông tin pháp lý ĐKDN</h2>
                <p className="text-xs text-text-main/65">
                  Hiển thị ở chân trang website và khối thông tin doanh nghiệp trên trang Giới thiệu.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="settings-taxCode" className="block text-sm font-medium text-text-main">
                Mã số doanh nghiệp / MST
              </label>
              <input
                id="settings-taxCode"
                type="text"
                value={taxCode}
                onChange={(event) => setTaxCode(event.target.value)}
                placeholder="1301037083"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm font-mono text-text-main focus:border-brand-primary focus:outline-none sm:max-w-xs"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-licenseVi"
                  className="block text-sm font-medium text-text-main"
                >
                  Giấy CNĐKDN — Số, ngày &amp; nơi cấp (Tiếng Việt)
                </label>
                <input
                  id="settings-licenseVi"
                  type="text"
                  value={businessLicenseVi}
                  onChange={(event) => setBusinessLicenseVi(event.target.value)}
                  placeholder="Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-licenseEn"
                  className="block text-sm font-medium text-text-main"
                >
                  Giấy CNĐKDN — Số, ngày &amp; nơi cấp (Tiếng Anh)
                </label>
                <input
                  id="settings-licenseEn"
                  type="text"
                  value={businessLicenseEn}
                  onChange={(event) => setBusinessLicenseEn(event.target.value)}
                  placeholder="Business Registration No. 1301037083, issued 05/09/2017"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-regAddressVi"
                  className="block text-sm font-medium text-text-main"
                >
                  Địa chỉ ĐKKD / Trụ sở chính (Tiếng Việt)
                </label>
                <textarea
                  id="settings-regAddressVi"
                  rows={2}
                  value={registeredAddressVi}
                  onChange={(event) => setRegisteredAddressVi(event.target.value)}
                  placeholder="Để trống sẽ dùng chung địa chỉ trụ sở phía trên"
                  className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-regAddressEn"
                  className="block text-sm font-medium text-text-main"
                >
                  Địa chỉ ĐKKD / Trụ sở chính (Tiếng Anh)
                </label>
                <textarea
                  id="settings-regAddressEn"
                  rows={2}
                  value={registeredAddressEn}
                  onChange={(event) => setRegisteredAddressEn(event.target.value)}
                  placeholder="Leave blank to reuse the main address above"
                  className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
            <p className="text-xs text-text-main/60">
              Để trống ô địa chỉ ĐKKD nếu trùng với địa chỉ giao dịch phía trên.
            </p>
          </section>

          <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-brand-primary/10 pb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-secondary/10 text-brand-secondary">
                <Globe className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-brand-primary">Liên kết ngoài</h2>
                <p className="text-xs text-text-main/65">
                  Để trống nếu chưa có website hoặc trang mạng xã hội chính thức.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-facebook"
                  className="block text-sm font-medium text-text-main"
                >
                  Facebook Fanpage URL
                </label>
                <input
                  id="settings-facebook"
                  type="url"
                  value={facebookUrl}
                  onChange={(event) => setFacebookUrl(event.target.value)}
                  placeholder="https://facebook.com/..."
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-hotel"
                  className="block text-sm font-medium text-text-main"
                >
                  Website Khách sạn URL
                </label>
                <input
                  id="settings-hotel"
                  type="url"
                  value={hotelWebsiteUrl}
                  onChange={(event) => setHotelWebsiteUrl(event.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving} className="min-h-11 cursor-pointer gap-2 px-6">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Đang lưu cài đặt...' : 'Lưu cài đặt'}</span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
