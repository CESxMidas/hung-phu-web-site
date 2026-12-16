import { redirect } from 'next/navigation';

export default async function LegacyBrandDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/ecosystems/${id}`);
}
