import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { studentSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// GET /api/students — tüm öğrencileri listeler
export async function GET() {
  const students = await prisma.student.findMany({
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { behaviors: true, abcLogs: true } },
    },
  });

  return jsonResponse({ students });
}

// POST /api/students — yeni öğrenci oluşturur
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = studentSchema.omit({ id: true }).safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz veri.");
  }

  const student = await prisma.student.create({
    data: { firstName: parsed.data.firstName.trim(), lastName: parsed.data.lastName.trim() },
  });

  return jsonResponse({ student }, { status: 201 });
}
