import type { NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { abcLogSchema } from "@/lib/schemas";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/api-response";

export async function OPTIONS() {
  return optionsResponse();
}

// POST /api/abc/log — ham (etiketlenmemiş) ABC gözlem kaydı oluşturur.
// Mobil/harici bir istemcinin anlık dokunma/kronometre verisini göndermesi içindir.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = abcLogSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Geçersiz gözlem verisi.");
  }

  const {
    studentId,
    behaviorId,
    durationSeconds,
    frequency,
    lessonName,
    subTopic,
    classSize,
    timestamp,
    recordedBy,
  } = parsed.data;

  const behavior = await prisma.studentBehavior.findFirst({
    where: { id: behaviorId, studentId },
  });
  if (!behavior) {
    return errorResponse("Öğrenci veya davranış bulunamadı.", 404);
  }

  const log = await prisma.abcLog.create({
    data: {
      studentId,
      behaviorId,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      durationSeconds,
      frequency,
      lessonName: lessonName || null,
      subTopic: subTopic || null,
      classSize: classSize || null,
      recordedBy: recordedBy || null,
    },
  });

  return jsonResponse({ log }, { status: 201 });
}
