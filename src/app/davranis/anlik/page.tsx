import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AnlikGozlemClient } from "./anlik-gozlem-client";

type PageProps = {
  searchParams: Promise<{ studentId?: string }>;
};

export default async function AnlikGozlemPage({ searchParams }: PageProps) {
  const { studentId } = await searchParams;

  if (!studentId) {
    redirect("/davranis");
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      behaviors: {
        select: {
          id: true,
          name: true,
          trackingType: true,
        },
      },
    },
  });

  if (!student) {
    redirect("/davranis");
  }

  const mappedStudent = {
    id: student.id,
    name: `${student.firstName} ${student.lastName}`,
    behaviors: student.behaviors.map((b) => ({
      id: b.id,
      name: b.name,
      trackingType: b.trackingType as "duration" | "frequency",
    })),
  };

  return <AnlikGozlemClient student={mappedStudent} />;
}
