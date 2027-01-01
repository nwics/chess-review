import type { Metadata } from "next";
import { LessonCatalog } from "@/components/learn/LessonCatalog";

export const metadata: Metadata = { title: "Learn" };

export default function Page() {
  return <LessonCatalog />;
}
