"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { inferBehaviorFunction } from "@/lib/abc-engine";
import {
  studentSchema,
  deleteStudentSchema,
  studentBehaviorSchema,
  deleteStudentBehaviorSchema,
  abcLogSchema,
  labelAbcLogSchema,
  deleteAbcLogSchema,
  type StudentInput,
  type DeleteStudentInput,
  type StudentBehaviorInput,
  type DeleteStudentBehaviorInput,
  type AbcLogInput,
  type LabelAbcLogInput,
  type DeleteAbcLogInput,
} from "@/lib/schemas";

export type ActionResult = {
  success: boolean;
  message: string;
  id?: string;
};

const BASE_PATH = "/davranis";

// Öğrenci kaydet (oluştur/güncelle)
export async function saveStudentAction(input: StudentInput): Promise<ActionResult> {
  try {
    const parsed = studentSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    const { id, firstName, lastName } = parsed.data;

    const student = id
      ? await prisma.student.update({
          where: { id },
          data: { firstName: firstName.trim(), lastName: lastName.trim() },
        })
      : await prisma.student.create({
          data: { firstName: firstName.trim(), lastName: lastName.trim() },
        });

    revalidatePath(BASE_PATH);
    return { success: true, message: id ? "Öğrenci güncellendi." : "Öğrenci eklendi.", id: student.id };
  } catch (error) {
    console.error("saveStudentAction error:", error);
    return { success: false, message: "Sistemsel bir hata oluştu." };
  }
}

// Öğrenci sil (davranışlar ve loglar cascade ile silinir)
export async function deleteStudentAction(input: DeleteStudentInput): Promise<ActionResult> {
  try {
    const parsed = deleteStudentSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz istek." };
    }

    await prisma.student.delete({ where: { id: parsed.data.id } });

    revalidatePath(BASE_PATH);
    return { success: true, message: "Öğrenci silindi." };
  } catch (error) {
    console.error("deleteStudentAction error:", error);
    return { success: false, message: "Öğrenci silinirken hata oluştu." };
  }
}

// Hedef davranış tanımla/güncelle
export async function saveStudentBehaviorAction(input: StudentBehaviorInput): Promise<ActionResult> {
  try {
    const parsed = studentBehaviorSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    const { id, studentId, name, trackingType } = parsed.data;

    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { id: true } });
    if (!student) {
      return { success: false, message: "Öğrenci bulunamadı." };
    }

    const behavior = id
      ? await prisma.studentBehavior.update({
          where: { id },
          data: { name: name.trim(), trackingType },
        })
      : await prisma.studentBehavior.create({
          data: { studentId, name: name.trim(), trackingType },
        });

    revalidatePath(BASE_PATH);
    return {
      success: true,
      message: id ? "Davranış başarıyla güncellendi." : "Davranış başarıyla eklendi.",
      id: behavior.id,
    };
  } catch (error) {
    console.error("saveStudentBehaviorAction error:", error);
    return { success: false, message: "Sistemsel bir hata oluştu." };
  }
}

// Hedef davranışı sil (bağlı loglar cascade ile silinir)
export async function deleteStudentBehaviorAction(
  input: DeleteStudentBehaviorInput,
): Promise<ActionResult> {
  try {
    const parsed = deleteStudentBehaviorSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz istek." };
    }

    const behavior = await prisma.studentBehavior.findUnique({ where: { id: parsed.data.id } });
    if (!behavior) {
      return { success: false, message: "Silinmek istenen davranış bulunamadı." };
    }

    await prisma.studentBehavior.delete({ where: { id: parsed.data.id } });

    revalidatePath(BASE_PATH);
    return { success: true, message: "Davranış başarıyla silindi." };
  } catch (error) {
    console.error("deleteStudentBehaviorAction error:", error);
    return { success: false, message: "Davranış silinirken hata oluştu." };
  }
}

// Ham (etiketlenmemiş) ABC gözlem kaydı oluştur (anlık dokunma/kronometre)
export async function createAbcLogAction(input: AbcLogInput): Promise<ActionResult> {
  try {
    const parsed = abcLogSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz gözlem verisi." };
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

    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { id: true } });
    if (!student) {
      return { success: false, message: "Öğrenci bulunamadı." };
    }

    const logDate = timestamp ? new Date(timestamp) : new Date();

    const log = await prisma.abcLog.create({
      data: {
        studentId,
        behaviorId,
        timestamp: logDate,
        durationSeconds,
        frequency,
        lessonName: lessonName || null,
        subTopic: subTopic || null,
        classSize: classSize || null,
        recordedBy: recordedBy || null,
      },
    });

    revalidatePath(BASE_PATH);
    return { success: true, message: "Davranış kaydı anlık olarak loglandı.", id: log.id };
  } catch (error) {
    console.error("createAbcLogAction error:", error);
    return { success: false, message: "Davranış kaydedilirken hata oluştu." };
  }
}

// Gün sonunda ham logu A (Antecedent) / C (Consequence) etiketleriyle yorumla
export async function labelAbcLogAction(input: LabelAbcLogInput): Promise<ActionResult> {
  try {
    const parsed = labelAbcLogSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz etiket verisi." };
    }

    const { id, antecedentTag, antecedentDisplay, consequenceTag, consequenceDisplay, teacherNotes } =
      parsed.data;

    const log = await prisma.abcLog.findUnique({ where: { id } });
    if (!log) {
      return { success: false, message: "Yorumlanacak davranış kaydı bulunamadı." };
    }

    const inference = inferBehaviorFunction(antecedentTag, consequenceTag);

    const updatedLog = await prisma.abcLog.update({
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

    revalidatePath(BASE_PATH);
    return {
      success: true,
      message: "Kayıt başarıyla yorumlandı ve UDA işlevi analiz edildi.",
      id: updatedLog.id,
    };
  } catch (error) {
    console.error("labelAbcLogAction error:", error);
    return { success: false, message: "Yorumlama işlemi sırasında sistemsel hata." };
  }
}

// Gözlem kaydını sil
export async function deleteAbcLogAction(input: DeleteAbcLogInput): Promise<ActionResult> {
  try {
    const parsed = deleteAbcLogSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Geçersiz istek." };
    }

    const log = await prisma.abcLog.findUnique({ where: { id: parsed.data.id } });
    if (!log) {
      return { success: false, message: "Silinecek kayıt bulunamadı." };
    }

    await prisma.abcLog.delete({ where: { id: parsed.data.id } });

    revalidatePath(BASE_PATH);
    return { success: true, message: "Gözlem kaydı başarıyla silindi." };
  } catch (error) {
    console.error("deleteAbcLogAction error:", error);
    return { success: false, message: "Kayıt silinirken hata meydana geldi." };
  }
}
