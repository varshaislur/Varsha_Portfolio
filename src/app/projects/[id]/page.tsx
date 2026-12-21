import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/data/projects";
import { DetailLayout } from "@/components/site/DetailLayout";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return projects.map((p) => ({ id: String(p.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find((p) => p.id === Number(id));
  return project ? { title: project.title, description: project.description } : {};
}

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const project = projects.find((p) => p.id === Number(id));
  if (!project) notFound();

  return (
    <DetailLayout
      backHref="/#projects"
      backLabel="All projects"
      detail={{
        ...project,
        kicker: project.highlight,
        images: project.images?.length ? project.images : [project.image],
        mobile: project.isMobileProject,
      }}
    />
  );
}
