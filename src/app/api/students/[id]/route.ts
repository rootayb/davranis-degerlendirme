import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { studentSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// GET /api/students/:id — öğrenciyi, davranışlarını ve gözlem kayıtlarını döndürür
export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      behaviors: true,
      abcLogs: { orderBy: { timestamp: "desc" } },
    },
  });

  if (!student) {
    return errorResponse("Öğrenci bulunamadı.", 404);
  }

  return jsonResponse({ student });
}

// PATCH /api/students/:id — ad/soyad günceller
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = studentSchema.omit({ id: true }).partial().safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz veri.");
  }

  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Öğrenci bulunamadı.", 404);
  }

  const student = await prisma.student.update({
    where: { id },
    data: {
      ...(parsed.data.firstName ? { firstName: parsed.data.firstName.trim() } : {}),
      ...(parsed.data.lastName ? { lastName: parsed.data.lastName.trim() } : {}),
    },
  });

  return jsonResponse({ student });
}

// DELETE /api/students/:id — öğrenciyi ve bağlı tüm davranış/log kayıtlarını siler
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Öğrenci bulunamadı.", 404);
  }

  await prisma.student.delete({ where: { id } });

  return jsonResponse({ success: true });
}
