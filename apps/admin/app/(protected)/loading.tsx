import { TableSkeleton } from '@/components/ui/Skeletons';

export default function ProtectedRouteLoading() {
  return <TableSkeleton rows={5} columns={4} />;
}
