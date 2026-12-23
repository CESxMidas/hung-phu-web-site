'use client';

import {
  ArchiveRestore,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type {
  JobApplication,
  JobApplicationStatus,
  JobEmploymentType,
  JobPosting,
  PaginatedJobApplicationsResponse,
} from '@hungphu/shared';
import { useAdminSession } from '@/components/AdminSessionProvider';
import {
  APPLICATION_STATUS_LABELS,
  ApplicationDetailModal,
} from '@/components/careers/ApplicationDetailModal';
import { JobFormDrawer } from '@/components/careers/JobFormDrawer';
import { TableSkeleton } from '@/components/ui/Skeletons';
import {
  ContentReviewModal,
  type ContentReviewTarget,
} from '@/components/workflow/ContentReviewModal';
import {
  SubmitReviewModal,
  type SubmitReviewTarget,
} from '@/components/workflow/SubmitReviewModal';
import {
  WorkflowFilterTabs,
  WorkflowStatusBadge,
  type WorkflowTabKey,
  classifyWorkflowItem,
  computeWorkflowTabCounts,
} from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnDateTime } from '@/lib/vn-datetime';

type CareersTab = 'JOBS' | 'APPLICATIONS';

const EMPLOYMENT_LABELS: Record<JobEmploymentType, string> = {
  FULL_TIME: 'Toàn thời gian',
  PART_TIME: 'Bán thời gian',
  INTERNSHIP: 'Thực tập',
};

function ApplicationStatusBadge({ status }: { status: JobApplicationStatus }) {
  const styles: Record<JobApplicationStatus, string> = {
    NEW: 'bg-amber-100 text-amber-900',
    REVIEWING: 'bg-blue-100 text-brand-secondary',
    INTERVIEW: 'bg-purple-100 text-purple-900',
    HIRED: 'bg-emerald-100 text-brand-primary',
    REJECTED: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}

export default function AdminCareersPage() {
  usePageTitle('Tuyển dụng');
  const { user } = useAdminSession();
  const isAdmin = user.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<CareersTab>('JOBS');
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPosting | null>(null);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [deleteJobTarget, setDeleteJobTarget] = useState<JobPosting | null>(null);
  const [jobWorkflowFilter, setJobWorkflowFilter] = useState<WorkflowTabKey>('ALL');
  const [jobSearch, setJobSearch] = useState('');
  const [reviewTarget, setReviewTarget] = useState<ContentReviewTarget | null>(null);
  const [submitTarget, setSubmitTarget] = useState<SubmitReviewTarget | null>(null);

  const [jobFilter, setJobFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | JobApplicationStatus>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [page, setPage] = useState(1);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [appsData, setAppsData] = useState<PaginatedJobApplicationsResponse>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
    totalPages: 1,
  });
  const [detailApp, setDetailApp] = useState<JobApplication | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const data = await apiFetch<JobPosting[]>('/admin/careers/jobs');
      setJobs(data);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không tải được vị trí tuyển dụng.');
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadApplications = useCallback(
    async (
      nextJobId: string,
      nextStatus: 'ALL' | JobApplicationStatus,
      nextSearch: string,
      nextPage: number
    ) => {
      try {
        const params = new URLSearchParams();
        if (nextJobId !== 'ALL') {
          params.set('jobId', nextJobId);
        }
        if (nextStatus !== 'ALL') {
          params.set('status', nextStatus);
        }
        if (nextSearch.trim()) {
          params.set('search', nextSearch.trim());
        }
        params.set('page', String(nextPage));
        params.set('pageSize', '12');

        const res = await apiFetch<PaginatedJobApplicationsResponse>(
          `/admin/careers/applications?${params.toString()}`
        );
        setAppsData(res);
      } catch (error) {
        toast.error(error instanceof ApiError ? error.message : 'Không tải được hồ sơ ứng tuyển.');
      } finally {
        setApplicationsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    async function initJobs(): Promise<void> {
      try {
        const data = await apiFetch<JobPosting[]>('/admin/careers/jobs');
        if (active) {
          setJobs(data);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof ApiError ? error.message : 'Không tải được vị trí tuyển dụng.'
          );
        }
      } finally {
        if (active) {
          setJobsLoading(false);
        }
      }
    }
    void initJobs();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function initApplications(): Promise<void> {
      try {
        const params = new URLSearchParams();
        if (jobFilter !== 'ALL') {
          params.set('jobId', jobFilter);
        }
        if (statusFilter !== 'ALL') {
          params.set('status', statusFilter);
        }
        if (activeSearch.trim()) {
          params.set('search', activeSearch.trim());
        }
        params.set('page', String(page));
        params.set('pageSize', '12');

        const res = await apiFetch<PaginatedJobApplicationsResponse>(
          `/admin/careers/applications?${params.toString()}`
        );
        if (active) {
          setAppsData(res);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof ApiError ? error.message : 'Không tải được hồ sơ ứng tuyển.'
          );
        }
      } finally {
        if (active) {
          setApplicationsLoading(false);
        }
      }
    }
    void initApplications();
    return () => {
      active = false;
    };
  }, [jobFilter, statusFilter, activeSearch, page]);

  const jobCounts = useMemo(() => computeWorkflowTabCounts(jobs), [jobs]);

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return jobs.filter((job) => {
      if (jobWorkflowFilter !== 'ALL' && classifyWorkflowItem(job) !== jobWorkflowFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        job.titleVi.toLowerCase().includes(q) ||
        job.titleEn.toLowerCase().includes(q) ||
        job.departmentVi.toLowerCase().includes(q)
      );
    });
  }, [jobSearch, jobWorkflowFilter, jobs]);

  function canEditJob(job: JobPosting): boolean {
    if (isAdmin) return true;
    if (job.status === 'PUBLISHED') return false;
    return !job.createdById || job.createdById === user.id;
  }

  function canDeleteJob(job: JobPosting): boolean {
    if (isAdmin) return true;
    if (job.status !== 'DRAFT' && job.status !== 'REJECTED') return false;
    return !job.createdById || job.createdById === user.id;
  }

  function canWithdrawJob(job: JobPosting): boolean {
    if (isAdmin) return false;
    if (job.status !== 'PENDING_REVIEW') return false;
    return !job.createdById || job.createdById === user.id;
  }

  async function handleToggleJobActive(job: JobPosting): Promise<void> {
    setBusyJobId(job.id);
    try {
      const updated = await apiFetch<JobPosting>(`/admin/careers/jobs/${job.id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !job.isActive }),
      });
      setJobs((prev) => prev.map((item) => (item.id === job.id ? { ...item, ...updated } : item)));
      toast.success(updated.isActive ? 'Đã bật hiển thị vị trí.' : 'Đã tạm ẩn vị trí.');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Cập nhật thất bại.');
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleUnpublishJob(job: JobPosting): Promise<void> {
    setBusyJobId(job.id);
    try {
      const updated = await apiFetch<JobPosting>(`/admin/careers/jobs/${job.id}/unpublish`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setJobs((prev) => prev.map((item) => (item.id === job.id ? { ...item, ...updated } : item)));
      toast.success(isAdmin ? 'Đã gỡ tin tuyển dụng về Nháp.' : 'Đã thu hồi tin về Nháp.');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể chuyển về Nháp.');
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleConfirmDeleteJob(): Promise<void> {
    if (!deleteJobTarget) {
      return;
    }
    setBusyJobId(deleteJobTarget.id);
    try {
      await apiFetch(`/admin/careers/jobs/${deleteJobTarget.id}`, { method: 'DELETE' });
      toast.success('Đã xóa vị trí tuyển dụng.');
      setDeleteJobTarget(null);
      await loadJobs();
      await loadApplications(jobFilter, statusFilter, activeSearch, page);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Xóa vị trí thất bại.');
    } finally {
      setBusyJobId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">Quản lý Tuyển dụng</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Đăng vị trí tuyển dụng song ngữ và tiếp nhận, theo dõi CV ứng viên trực tuyến.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingJob(null);
            setDrawerOpen(true);
          }}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Thêm vị trí mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-brand-primary/12 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('JOBS')}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
            activeTab === 'JOBS'
              ? 'bg-brand-primary text-white shadow-xs'
              : 'border border-brand-primary/18 bg-surface text-text-main hover:bg-surface-soft'
          }`}
        >
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          <span>Vị trí tuyển dụng ({jobs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('APPLICATIONS')}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
            activeTab === 'APPLICATIONS'
              ? 'bg-brand-primary text-white shadow-xs'
              : 'border border-brand-primary/18 bg-surface text-text-main hover:bg-surface-soft'
          }`}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Hồ sơ ứng tuyển ({appsData.total})</span>
        </button>
      </div>

      {activeTab === 'JOBS' ? (
        jobsLoading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-xs xl:flex-row xl:items-center xl:justify-between">
              <WorkflowFilterTabs
                activeTab={jobWorkflowFilter}
                onChange={setJobWorkflowFilter}
                counts={jobCounts}
              />
              <div className="relative w-full xl:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-main/50"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Tìm vị trí hoặc bộ phận..."
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="rounded-2xl border border-brand-primary/15 bg-surface p-10 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-brand-primary/50" aria-hidden="true" />
                <p className="mt-3 text-base font-semibold text-brand-primary">
                  {jobs.length === 0
                    ? 'Chưa có vị trí tuyển dụng nào'
                    : 'Không tìm thấy vị trí phù hợp bộ lọc'}
                </p>
                <p className="mt-1 text-sm text-text-main/70">
                  {jobs.length === 0
                    ? 'Bấm "Thêm vị trí mới" để đăng tuyển trên Website.'
                    : 'Thử chọn tab "Tất cả" hoặc xóa từ khóa tìm kiếm.'}
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-brand-primary/12 bg-surface-soft/75 text-xs font-semibold uppercase tracking-wider text-brand-primary">
                        <th className="px-4 py-3.5">Vị trí / Bộ phận</th>
                        <th className="px-4 py-3.5">Hình thức</th>
                        <th className="px-4 py-3.5">Hạn nộp</th>
                        <th className="px-4 py-3.5">Hồ sơ</th>
                        <th className="px-4 py-3.5">Trạng thái</th>
                        <th className="px-4 py-3.5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-primary/10">
                      {filteredJobs.map((job) => {
                        const isEditable = canEditJob(job);
                        return (
                          <tr key={job.id} className="hover:bg-surface-soft/35">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                {job.thumbnailUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={job.thumbnailUrl}
                                    alt={job.titleVi}
                                    className="h-11 w-14 shrink-0 rounded-lg border border-brand-primary/12 object-cover"
                                  />
                                ) : null}
                                <div className="min-w-0">
                                  <p className="font-semibold text-brand-primary">{job.titleVi}</p>
                                  <p className="text-xs text-text-main/70">{job.departmentVi}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-text-main">
                              {EMPLOYMENT_LABELS[job.employmentType]}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-text-main/80">
                              {job.deadline ? formatVnDateTime(job.deadline) : 'Không giới hạn'}
                            </td>
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setJobFilter(job.id);
                                  setPage(1);
                                  setActiveTab('APPLICATIONS');
                                }}
                                className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-brand-primary/20 bg-surface-soft px-2.5 text-xs font-semibold text-brand-primary hover:bg-brand-accent/20"
                              >
                                <span>{job._count?.applications ?? 0} CV</span>
                              </button>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col items-start gap-1">
                                <WorkflowStatusBadge
                                  item={job}
                                  reviewExpiresAt={job.reviewExpiresAt}
                                />
                                {job.status === 'DRAFT' && job.autoReturnedReason ? (
                                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                                    Tự trả về nháp
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                {isAdmin && job.status === 'PENDING_REVIEW' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        resourceType: 'JOB',
                                        id: job.id,
                                        titleVi: job.titleVi,
                                        titleEn: job.titleEn,
                                        authorName: job.createdBy?.fullName,
                                        proposedAt: job.scheduledAt,
                                        reviewExpiresAt: job.reviewExpiresAt,
                                      })
                                    }
                                    className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl bg-brand-secondary/10 px-3 text-xs font-semibold text-brand-secondary hover:bg-brand-secondary/20"
                                  >
                                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Duyệt</span>
                                  </button>
                                ) : null}

                                {isEditable && (job.status === 'DRAFT' || job.status === 'REJECTED') ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSubmitTarget({
                                        resourceType: 'JOB',
                                        id: job.id,
                                        titleVi: job.titleVi,
                                        proposedAt: job.scheduledAt,
                                      })
                                    }
                                    className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl bg-amber-100 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-200"
                                  >
                                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Gửi duyệt</span>
                                  </button>
                                ) : null}

                                {isAdmin && job.status === 'PUBLISHED' ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyJobId === job.id}
                                      onClick={() => void handleToggleJobActive(job)}
                                      className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl border border-brand-primary/20 px-2.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                                    >
                                      {job.isActive ? (
                                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                      ) : (
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      )}
                                      <span>{job.isActive ? 'Ẩn' : 'Hiện'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyJobId === job.id}
                                      onClick={() => void handleUnpublishJob(job)}
                                      className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                    >
                                      <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Gỡ nháp</span>
                                    </button>
                                  </>
                                ) : canWithdrawJob(job) ? (
                                  <button
                                    type="button"
                                    disabled={busyJobId === job.id}
                                    onClick={() => void handleUnpublishJob(job)}
                                    className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                  >
                                    <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Thu hồi</span>
                                  </button>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingJob(job);
                                    setDrawerOpen(true);
                                  }}
                                  aria-label={`Sửa ${job.titleVi}`}
                                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 text-brand-primary hover:bg-surface-soft"
                                >
                                  {isEditable ? (
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </button>

                                {canDeleteJob(job) ? (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteJobTarget(job)}
                                    aria-label={`Xóa ${job.titleVi}`}
                                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-red-200 text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {/* Bộ lọc hồ sơ */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-primary/15 bg-surface p-4">
            <select
              value={jobFilter}
              onChange={(e) => {
                setJobFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo vị trí"
              className="min-h-11 rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
            >
              <option value="ALL">Tất cả vị trí</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.titleVi}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | JobApplicationStatus);
                setPage(1);
              }}
              aria-label="Lọc theo trạng thái"
              className="min-h-11 rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
            >
              <option value="ALL">Tất cả trạng thái</option>
              {(Object.keys(APPLICATION_STATUS_LABELS) as JobApplicationStatus[]).map((key) => (
                <option key={key} value={key}>
                  {APPLICATION_STATUS_LABELS[key]}
                </option>
              ))}
            </select>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveSearch(searchInput);
                setPage(1);
              }}
              className="flex min-w-[240px] flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-main/50"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm tên, SĐT hoặc email ứng viên..."
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pr-3 pl-9 text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/25 bg-surface-soft px-4 text-sm font-semibold text-brand-primary hover:bg-brand-accent/20"
              >
                Tìm
              </button>
            </form>
          </div>

          {applicationsLoading ? (
            <TableSkeleton rows={5} columns={5} />
          ) : appsData.items.length === 0 ? (
            <div className="rounded-2xl border border-brand-primary/15 bg-surface p-10 text-center text-sm text-text-main/75">
              Chưa có hồ sơ ứng tuyển nào phù hợp.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-brand-primary/12 bg-surface-soft/75 text-xs font-semibold uppercase tracking-wider text-brand-primary">
                      <th className="px-4 py-3.5">Ứng viên</th>
                      <th className="px-4 py-3.5">Vị trí ứng tuyển</th>
                      <th className="px-4 py-3.5">CV đính kèm</th>
                      <th className="px-4 py-3.5">Trạng thái</th>
                      <th className="px-4 py-3.5">Ngày nộp</th>
                      <th className="px-4 py-3.5 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-primary/10">
                    {appsData.items.map((item) => (
                      <tr key={item.id} className="hover:bg-surface-soft/35">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-brand-primary">{item.fullName}</p>
                          <p className="text-xs text-text-main/75">
                            {item.phone} · {item.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-text-main">{item.job?.titleVi ?? '—'}</p>
                          <p className="text-xs text-text-main/70">{item.job?.departmentVi}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {item.cvFileUrl ? (
                              <a
                                href={item.cvFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-primary/25 bg-surface-soft px-2.5 py-1 text-xs font-semibold text-brand-primary hover:bg-brand-accent/20"
                              >
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>File CV</span>
                              </a>
                            ) : null}
                            {item.cvLinkUrl ? (
                              <a
                                href={item.cvLinkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-secondary/25 bg-surface-soft px-2.5 py-1 text-xs font-semibold text-brand-secondary hover:bg-surface"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Link CV</span>
                              </a>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <ApplicationStatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-text-main/80">
                          {formatVnDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setDetailApp(item)}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-surface-soft px-3.5 text-xs font-semibold text-brand-primary hover:bg-brand-accent/20"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xem / Xử lý</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {appsData.totalPages > 1 ? (
                <div className="flex items-center justify-between border-t border-brand-primary/12 px-4 py-3 text-sm">
                  <span className="text-text-main/75">
                    Trang {appsData.page} / {appsData.totalPages} ({appsData.total} hồ sơ)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={appsData.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={appsData.page >= appsData.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Modal xác nhận xóa mềm vị trí */}
      {deleteJobTarget ? (
        <div
          onClick={() => setDeleteJobTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold text-brand-primary">Xác nhận xóa vị trí</h2>
            <p className="mt-2 text-sm text-text-main/85">
              Vị trí <strong>{deleteJobTarget.titleVi}</strong> sẽ bị ẩn khỏi trang Tuyển dụng.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteJobTarget(null)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busyJobId === deleteJobTarget.id}
                onClick={handleConfirmDeleteJob}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                Xóa vị trí
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {drawerOpen ? (
        <JobFormDrawer
          key={editingJob?.id ?? 'new-job'}
          editingJob={editingJob}
          onClose={() => setDrawerOpen(false)}
          onSaved={() => {
            void loadJobs();
          }}
        />
      ) : null}

      {detailApp ? (
        <ApplicationDetailModal
          key={detailApp.id}
          application={detailApp}
          isAdmin={isAdmin}
          onClose={() => setDetailApp(null)}
          onUpdated={() => {
            void loadJobs();
            void loadApplications(jobFilter, statusFilter, activeSearch, page);
          }}
        />
      ) : null}

      <ContentReviewModal
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onCompleted={() => {
          void loadJobs();
        }}
      />

      <SubmitReviewModal
        target={submitTarget}
        onClose={() => setSubmitTarget(null)}
        onSubmitted={() => {
          void loadJobs();
        }}
      />
    </div>
  );
}
