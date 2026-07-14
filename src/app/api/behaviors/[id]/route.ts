import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { studentBehaviorSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// PATCH /api/behaviors/:id — davranış adını/ölçüm türünü günceller
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = studentBehaviorSchema.omit({ id: true, studentId: true }).partial().safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz veri.");
  }

  const existing = await prisma.studentBehavior.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Davranış bulunamadı.", 404);
  }

  const behavior = await prisma.studentBehavior.update({
    where: { id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.trackingType ? { trackingType: parsed.data.trackingType } : {}),
    },
  });

  return jsonResponse({ behavior });
}

// DELETE /api/behaviors/:id — davranışı ve bağlı gözlem kayıtlarını siler
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const existing = await prisma.studentBehavior.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Davranış bulunamadı.", 404);
  }

  await prisma.studentBehavior.delete({ where: { id } });

  return jsonResponse({ success: true });
}
