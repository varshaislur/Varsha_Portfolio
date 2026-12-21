import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { experience } from "@/data/experience";
import { DetailLayout } from "@/components/site/DetailLayout";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return experience.map((e) => ({ id: String(e.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = experience.find((e) => e.id === Number(id));
  return item ? { title: item.title, description: item.description } : {};
}

export default async function ExperiencePage({ params }: Props) {
  const { id } = await params;
  const item = experience.find((e) => e.id === Number(id));
  if (!item) notFound();

  return (
    <DetailLayout
      backHref="/#experience"
      backLabel="Experience"
      detail={{
        ...item,
        title: item.role,
        kicker: `${item.company}, ${item.period}`,
        images: [item.image],
        single: true,
      }}
    />
  );
}
