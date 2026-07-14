import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { inferBehaviorFunction } from "@/lib/abc-engine";
import { labelAbcLogSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// PATCH /api/abc/log/:id — ham kaydı A (Antecedent) / C (Consequence) etiketleriyle yorumlar
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = labelAbcLogSchema.omit({ id: true }).safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz etiket verisi.");
  }

  const existing = await prisma.abcLog.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Gözlem kaydı bulunamadı.", 404);
  }

  const { antecedentTag, antecedentDisplay, consequenceTag, consequenceDisplay, teacherNotes } = parsed.data;
  const inference = inferBehaviorFunction(antecedentTag, consequenceTag);

  const log = await prisma.abcLog.update({
    where: { id },
    data: {
      antecedentTag,
      antecedentDisplay,
      consequenceTag,
      consequenceDisplay,
      teacherNotes: teacherNotes || null,
      inferredFunction: inference.primary,
      confidenceScore: inference.confidence,
    },
  });

  return jsonResponse({ log });
}

// DELETE /api/abc/log/:id — gözlem kaydını siler
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const existing = await prisma.abcLog.findUnique({ where: { id } });
  if (!existing) {
    return errorResponse("Gözlem kaydı bulunamadı.", 404);
  }

  await prisma.abcLog.delete({ where: { id } });

  return jsonResponse({ success: true });
}
