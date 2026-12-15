import { Button } from '@hungphu/ui';

export default function AdminHomePage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="rounded-2xl bg-surface p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-secondary">
          Quản trị nội dung
        </p>
        <h1 className="mt-2 text-2xl font-bold text-text-main">Hưng Phú Admin Portal</h1>
        <div className="mt-6">
          <Button variant="secondary">Đăng nhập quản trị</Button>
        </div>
      </div>
    </main>
  );
}
