import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { analyzeAbcLogs } from "@/lib/abc-engine";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// GET /api/students/:id/report?behaviorId=... — RAM raporu metnini ve analiz
// özetini JSON olarak döndürür. `behaviorId` verilmezse öğrencinin ilk
// davranışı esas alınır ve öğrencinin TÜM logları analiz edilir (dashboard
// ile aynı davranış).
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: studentId } = await context.params;
  const behaviorIdFilter = request.nextUrl.searchParams.get("behaviorId");

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      behaviors: true,
      abcLogs: behaviorIdFilter ? { where: { behaviorId: behaviorIdFilter } } : true,
    },
  });

  if (!student) {
    return errorResponse("Öğrenci bulunamadı.", 404);
  }

  const behaviorName =
    (behaviorIdFilter && student.behaviors.find((b) => b.id === behaviorIdFilter)?.name) ||
    student.behaviors[0]?.name ||
    "Problem Davranış";

  const report = analyzeAbcLogs(
    behaviorName,
    student.abcLogs.map((log) => ({
      durationSeconds: log.durationSeconds,
      frequency: log.frequency,
      antecedentTag: log.antecedentTag,
      consequenceTag: log.consequenceTag,
    })),
  );

  return jsonResponse({ report });
}
