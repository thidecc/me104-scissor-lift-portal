import { notFound } from "next/navigation";
import { getMemberById, getPartByCode, PARTS } from "@/data/parts";
import PartDetailClient from "@/components/PartDetailClient";

export function generateStaticParams() {
  return PARTS.map((p) => ({ code: p.code }));
}

export default async function PartPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const part = getPartByCode(code);
  if (!part) notFound();
  const owner = getMemberById(part.assignee)!;
  return <PartDetailClient part={part} owner={owner} />;
}
