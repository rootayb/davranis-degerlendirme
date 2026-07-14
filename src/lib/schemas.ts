import { z } from "zod";

export const studentSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, "Ad zorunludur."),
  lastName: z.string().min(1, "Soyad zorunludur."),
});

export type StudentInput = z.infer<typeof studentSchema>;

export const deleteStudentSchema = z.object({
  id: z.string().min(1, "Silinecek kayıt seçilmelidir."),
});

export type DeleteStudentInput = z.infer<typeof deleteStudentSchema>;

export const studentBehaviorSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().min(1, "Öğrenci seçimi zorunludur."),
  name: z.string().min(2, "Davranış adı en az 2 karakter olmalıdır."),
  trackingType: z.enum(["duration", "frequency"]),
});

export type StudentBehaviorInput = z.infer<typeof studentBehaviorSchema>;

export const deleteStudentBehaviorSchema = z.object({
  id: z.string().min(1, "Silinecek davranış seçilmelidir."),
});

export type DeleteStudentBehaviorInput = z.infer<typeof deleteStudentBehaviorSchema>;

export const abcLogSchema = z.object({
  id: z.string().optional(),
  studentId: z.string().min(1, "Öğrenci seçimi zorunludur."),
  behaviorId: z.string().min(1, "Davranış seçimi zorunludur."),
  durationSeconds: z.number().int().nonnegative().default(0),
  frequency: z.number().int().positive().default(1),
  lessonName: z.string().optional().nullable(),
  subTopic: z.string().optional().nullable(),
  classSize: z.number().int().nonnegative().optional().nullable(),
  timestamp: z.string().optional().nullable(),
  recordedBy: z.string().optional().nullable(),
});

export type AbcLogInput = z.infer<typeof abcLogSchema>;

export const labelAbcLogSchema = z.object({
  id: z.string().min(1, "Log ID zorunludur."),
  antecedentTag: z.string().min(1, "Öncesi (Antecedent) seçimi zorunludur."),
  antecedentDisplay: z.string().min(1, "Öncesi açıklaması zorunludur."),
  consequenceTag: z.string().min(1, "Sonrası (Consequence) seçimi zorunludur."),
  consequenceDisplay: z.string().min(1, "Sonrası açıklaması zorunludur."),
  teacherNotes: z
    .string()
    .max(1000, "Not en fazla 1000 karakter olabilir.")
    .optional()
    .nullable(),
});

export type LabelAbcLogInput = z.infer<typeof labelAbcLogSchema>;

export const deleteAbcLogSchema = z.object({
  id: z.string().min(1, "Silinecek kayıt seçilmelidir."),
});

export type DeleteAbcLogInput = z.infer<typeof deleteAbcLogSchema>;
