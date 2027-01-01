import type { Metadata } from "next";
import { LessonPlayer } from "@/components/learn/LessonPlayer";
import { LESSONS } from "@/data/lessons";

interface Props {
  params: Promise<{ lesson: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lesson } = await params;
  return { title: LESSONS.find((l) => l.id === lesson)?.title };
}

export default async function Page({ params }: Props) {
  const { lesson } = await params;
  return <LessonPlayer key={lesson} id={lesson} />;
}
