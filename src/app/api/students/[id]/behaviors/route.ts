import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { studentBehaviorSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// GET /api/students/:id/behaviors — öğrencinin tanımlı hedef davranışlarını listeler
export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const behaviors = await prisma.studentBehavior.findMany({
    where: { studentId: id },
    orderBy: { createdAt: "asc" },
  });

  return jsonResponse({ behaviors });
}

// POST /api/students/:id/behaviors — yeni hedef davranış tanımlar
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: studentId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = studentBehaviorSchema.omit({ id: true, studentId: true }).safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz veri.");
  }

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) {
    return errorResponse("Öğrenci bulunamadı.", 404);
  }

  const behavior = await prisma.studentBehavior.create({
    data: {
      studentId,
      name: parsed.data.name.trim(),
      trackingType: parsed.data.trackingType,
    },
  });

  return jsonResponse({ behavior }, { status: 201 });
}
