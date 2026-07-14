"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ClipboardCheck,
  FileText,
  User,
  Plus,
  ArrowUpRight,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Copy,
  Trash2,
  Users,
} from "lucide-react";

import { deleteAbcLogAction, saveStudentAction, deleteStudentAction } from "@/app/actions";
import { useActionFeedback } from "@/components/ui/action-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName } from "@/components/ui/field";
import { SectionHeading } from "@/components/ui/section-heading";
import { DisclosureCard } from "@/components/ui/disclosure-card";
import { BehaviorProfileEditor } from "@/components/davranis/behavior-profile-editor";
import { AbcLabelingModal } from "@/components/davranis/abc-labeling-modal";
import { BehaviorEvaluationDisclaimerGate } from "@/components/davranis/behavior-evaluation-disclaimer";
import { analyzeAbcLogs } from "@/lib/abc-engine";

type Behavior = {
  id: string;
  name: string;
  trackingType: string;
};

type AbcLog = {
  id: string;
  studentId: string;
  behaviorId: string;
  timestamp: string;
  durationSeconds: number;
  frequency: number;
  lessonName: string | null;
  subTopic: string | null;
  classSize: number | null;
  antecedentTag: string | null;
  antecedentDisplay: string | null;
  consequenceTag: string | null;
  consequenceDisplay: string | null;
  teacherNotes: string | null;
  inferredFunction: string | null;
  confidenceScore: number | null;
  behavior: {
    name: string;
  };
};

type Student = {
  id: string;
  name: string;
  behaviors: Behavior[];
  abcLogs: AbcLog[];
};

type AbcDashboardClientProps = {
  students: Student[];
};

/**
 * Gözlem kayıtlarını kaydedildikleri davranış adı altında gruplar; her grup
 * açılır/kapanır bir kart olarak gösterilerek gün sonu değerlendirme
 * ekranında veriler dağınık bir liste yerine kategorize edilmiş, taranması
 * kolay bloklar halinde sunulur.
 */
function groupLogsByBehavior(logs: AbcLog[]) {
  const groups = new Map<string, { behaviorId: string; name: string; logs: AbcLog[] }>();
  for (const log of logs) {
    const existing = groups.get(log.behaviorId);
    if (existing) {
      existing.logs.push(log);
    } else {
      groups.set(log.behaviorId, { behaviorId: log.behaviorId, name: log.behavior.name, logs: [log] });
    }
  }
  return Array.from(groups.values());
}

function StudentQuickManager({ students }: { students: Student[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { showResult } = useActionFeedback();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;

    startTransition(async () => {
      const result = await saveStudentAction({ firstName: firstName.trim(), lastName: lastName.trim() });
      showResult(result, { successTitle: "Öğrenci Eklendi", errorTitle: "Hata" });
      if (result.success) {
        setFirstName("");
        setLastName("");
        router.refresh();
      }
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`'${name}' kaydını silmek istediğinize emin misiniz? Bu işlem öğrencinin tüm davranış ve gözlem kayıtlarını da silecektir.`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteStudentAction({ id });
      showResult(result, { successTitle: "Öğrenci Silindi", errorTitle: "Hata" });
      if (result.success) {
        router.refresh();
      }
    });
  };

  return (
    <DisclosureCard
      eyebrow="Kayıtlar"
      title="Öğrencileri Yönet"
      description="Bu bağımsız modülde davranış izlenecek öğrencileri burada ekler/silersiniz."
      summary={
        <span className="rounded-full border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-base)] px-2 py-0.5 text-[10px] font-bold text-[color:var(--panel-text-muted)]">
          {students.length} kayıt
        </span>
      }
    >
      <div className="grid gap-4 md:grid-cols-[1fr_320px]">
        <div className="grid gap-2">
          {students.length === 0 ? (
            <div className="rounded-[var(--panel-radius-card)] border border-dashed border-[color:var(--panel-border)] p-6 text-center text-sm text-[color:var(--panel-text-soft)]">
              Henüz öğrenci eklenmedi.
            </div>
          ) : (
            students.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] px-3 py-2"
              >
                <span className="text-sm font-medium text-[color:var(--panel-text)]">{student.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleDelete(student.id, student.name)}
                  className="text-[color:var(--panel-danger-text)] hover:bg-[color:var(--panel-danger-bg)]"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAdd} className="grid gap-3">
          <Field label="Ad">
            <input
              className={inputClassName()}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={isPending}
              required
            />
          </Field>
          <Field label="Soyad">
            <input
              className={inputClassName()}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={isPending}
              required
            />
          </Field>
          <Button type="submit" disabled={isPending || !firstName.trim() || !lastName.trim()} className="flex items-center justify-center gap-2">
            <Plus className="size-4" />
            Öğrenci Ekle
          </Button>
        </form>
      </div>
    </DisclosureCard>
  );
}

export function AbcDashboardClient({ students }: AbcDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"behaviors" | "labeling" | "reporting">("behaviors");
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || "");
  const [activeLabelingLog, setActiveLabelingLog] = useState<AbcLog | null>(null);
  const [isPending, startTransition] = useTransition();
  const { showResult } = useActionFeedback();

  // Öğrenci ekleme/silme sonrası (router.refresh ile gelen yeni students
  // listesi) seçili öğrenci artık listede yoksa veya hiç seçim yapılmamışsa
  // ilk öğrenciye düş.
  useEffect(() => {
    if (!students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(students[0]?.id || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students]);

  const activeStudent = students.find((s) => s.id === selectedStudentId);

  const rawLogs = activeStudent?.abcLogs.filter((log) => !log.antecedentTag || !log.consequenceTag) || [];
  const labeledLogs = activeStudent?.abcLogs.filter((log) => log.antecedentTag && log.consequenceTag) || [];
  const rawLogGroups = groupLogsByBehavior(rawLogs);
  const labeledLogGroups = groupLogsByBehavior(labeledLogs);

  const reportData = activeStudent
    ? analyzeAbcLogs(
        activeStudent.behaviors[0]?.name || "Problem Davranış",
        activeStudent.abcLogs.map((l) => ({
          durationSeconds: l.durationSeconds,
          frequency: l.frequency,
          antecedentTag: l.antecedentTag,
          consequenceTag: l.consequenceTag,
        })),
      )
    : null;

  const handleCopyReport = () => {
    if (reportData?.reportText) {
      navigator.clipboard.writeText(reportData.reportText);
      alert("Rapor metni panoya kopyalandı!");
    }
  };

  const handleDeleteLog = (id: string) => {
    if (!confirm("Bu gözlem kaydını silmek istediğinize emin misiniz?")) return;

    startTransition(async () => {
      const result = await deleteAbcLogAction({ id });
      showResult(result, {
        successTitle: "Kayıt Silindi",
        errorTitle: "Hata",
      });
      if (result.success) {
        router.refresh();
      }
    });
  };

  return (
    <div className="grid gap-6">
      <SectionHeading eyebrow="Davranış Değerlendirme" title="UDA Temelli ABC Otomasyon Modülü" />

      <StudentQuickManager students={students} />

      <BehaviorEvaluationDisclaimerGate>
        <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[color:var(--panel-success-border)] bg-[color:var(--panel-success-bg)] text-[color:var(--panel-success-text)]">
              <User className="size-5" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[color:var(--panel-text-soft)]">
                Aktif Öğrenci
              </label>
              {students.length === 0 ? (
                <span className="text-sm text-[color:var(--panel-text-soft)]">Önce bir öğrenci ekleyin</span>
              ) : (
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="mt-0.5 cursor-pointer border-none bg-transparent p-0 pr-6 text-sm font-semibold text-[color:var(--panel-text)] focus:outline-none"
                >
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {activeStudent && (
            <Link
              href={`/davranis/anlik?studentId=${activeStudent.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--panel-success-text)] px-4 py-2 text-xs font-bold text-[color:var(--panel-bg-base)] shadow-lg transition hover:opacity-90"
            >
              <Activity className="size-4 animate-pulse" />
              Sınıf İçi Anlık Veri Girişi
              <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </Card>

        {activeStudent ? (
          <div className="grid gap-6">
            <div className="flex select-none gap-2 overflow-x-auto border-b border-[color:var(--panel-border)]">
              <button
                onClick={() => setActiveTab("behaviors")}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "behaviors"
                    ? "border-[color:var(--panel-success-text)] text-[color:var(--panel-text)]"
                    : "border-transparent text-[color:var(--panel-text-soft)] hover:text-[color:var(--panel-text)]"
                }`}
              >
                <Activity className="size-4" />
                1. Hedef Davranışlar
              </button>
              <button
                onClick={() => setActiveTab("labeling")}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "labeling"
                    ? "border-[color:var(--panel-success-text)] text-[color:var(--panel-text)]"
                    : "border-transparent text-[color:var(--panel-text-soft)] hover:text-[color:var(--panel-text)]"
                }`}
              >
                <ClipboardCheck className="size-4" />
                2. Gün Sonu Değerlendirme
                {rawLogs.length > 0 && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-[color:var(--panel-danger-text)] text-[10px] font-bold leading-none text-[color:var(--panel-bg-base)]">
                    {rawLogs.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("reporting")}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "reporting"
                    ? "border-[color:var(--panel-success-text)] text-[color:var(--panel-text)]"
                    : "border-transparent text-[color:var(--panel-text-soft)] hover:text-[color:var(--panel-text)]"
                }`}
              >
                <FileText className="size-4" />
                3. RAM Raporu & Analiz
              </button>
            </div>

            {activeTab === "behaviors" && (
              <BehaviorProfileEditor
                studentId={activeStudent.id}
                studentName={activeStudent.name}
                initialBehaviors={activeStudent.behaviors}
              />
            )}

            {activeTab === "labeling" && (
              <div className="grid gap-6">
                <Card padding="md" className="space-y-4">
                  <SectionHeading title="Yorumlanmayı Bekleyen Gözlemler (Ham Veriler)" />
                  <p className="text-xs text-[color:var(--panel-text-soft)]">
                    Gün içinde mobil veri giriş ekranından kaydedilen ham veriler. Davranış öncesi (A) ve
                    sonrasını (C) seçerek analizi tamamlayın.
                  </p>

                  {rawLogGroups.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 rounded-[var(--panel-radius-card)] border border-dashed border-[color:var(--panel-border)] p-8 text-center text-sm text-[color:var(--panel-text-soft)]">
                      <CheckCircle2 className="size-5 text-[color:var(--panel-success-text)]" />
                      Yorumlanmayı bekleyen ham veri bulunmuyor. Tüm gözlemler güncellendi!
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {rawLogGroups.map((group) => (
                        <DisclosureCard
                          key={group.behaviorId}
                          title={group.name}
                          defaultOpen
                          summary={
                            <span className="rounded-full border border-[color:var(--panel-danger-border)] bg-[color:var(--panel-danger-bg)] px-2 py-0.5 text-[10px] font-bold text-[color:var(--panel-danger-text)]">
                              {group.logs.length} ham kayıt
                            </span>
                          }
                        >
                          <div className="grid gap-3">
                            {group.logs.map((log) => (
                              <div
                                key={log.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-[color:var(--panel-danger-border)] bg-[color:var(--panel-danger-bg)]/30 p-4 transition"
                              >
                                <div className="min-w-0">
                                  <span className="text-xs text-[color:var(--panel-text-soft)]">
                                    {new Date(log.timestamp).toLocaleString("tr-TR", {
                                      dateStyle: "short",
                                      timeStyle: "short",
                                    })}
                                  </span>
                                  {log.lessonName && (
                                    <div className="mt-1 text-xs text-[color:var(--panel-text-muted)]">
                                      Ders: {log.lessonName} {log.subTopic ? `| ${log.subTopic}` : ""}
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-medium text-[color:var(--panel-text-soft)]">
                                    {log.durationSeconds > 0
                                      ? `Süre: ${log.durationSeconds} sn`
                                      : `Sıklık: ${log.frequency} kez`}
                                  </span>
                                  <Button
                                    size="sm"
                                    className="bg-[color:var(--panel-success-text)] font-bold text-[color:var(--panel-bg-base)] hover:opacity-90"
                                    onClick={() => setActiveLabelingLog(log)}
                                  >
                                    Yorumla
                                    <ChevronRight className="size-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </DisclosureCard>
                      ))}
                    </div>
                  )}
                </Card>

                <Card padding="md" className="space-y-4">
                  <SectionHeading title="Tamamlanan ABC Gözlem Kayıtları" />

                  {labeledLogGroups.length === 0 ? (
                    <div className="rounded-[var(--panel-radius-card)] border border-dashed border-[color:var(--panel-border)] p-8 text-center text-sm text-[color:var(--panel-text-soft)]">
                      Henüz yorumlanmış ve analiz edilmiş bir gözlem kaydı bulunmuyor.
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {labeledLogGroups.map((group) => (
                        <DisclosureCard
                          key={group.behaviorId}
                          title={group.name}
                          defaultOpen
                          summary={
                            <span className="rounded-full border border-[color:var(--panel-success-border)] bg-[color:var(--panel-success-bg)] px-2 py-0.5 text-[10px] font-bold text-[color:var(--panel-success-text)]">
                              {group.logs.length} yorumlanmış kayıt
                            </span>
                          }
                        >
                          <div className="grid gap-3">
                            {group.logs.map((log) => (
                              <div
                                key={log.id}
                                className="grid gap-4 rounded-xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] p-4 transition hover:border-[color:var(--panel-border-strong)] sm:grid-cols-[1fr_auto]"
                              >
                                <div className="space-y-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs text-[color:var(--panel-text-soft)]">
                                      {new Date(log.timestamp).toLocaleString("tr-TR", {
                                        dateStyle: "short",
                                        timeStyle: "short",
                                      })}
                                    </span>
                                    {log.lessonName && (
                                      <span className="rounded border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-elevated)] px-2 py-0.5 text-xs text-[color:var(--panel-text-muted)]">
                                        {log.lessonName}
                                      </span>
                                    )}
                                  </div>

                                  <div className="grid gap-2 pt-1 text-xs sm:grid-cols-2">
                                    <div className="rounded-lg border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-base)] p-2.5">
                                      <span className="mb-1 block font-bold text-[color:var(--panel-text-soft)]">
                                        A (Antecedent - Öncesi)
                                      </span>
                                      <span className="text-[color:var(--panel-text)]">{log.antecedentDisplay}</span>
                                    </div>
                                    <div className="rounded-lg border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-base)] p-2.5">
                                      <span className="mb-1 block font-bold text-[color:var(--panel-text-soft)]">
                                        C (Consequence - Sonrası)
                                      </span>
                                      <span className="text-[color:var(--panel-text)]">{log.consequenceDisplay}</span>
                                    </div>
                                  </div>

                                  {log.teacherNotes && (
                                    <div className="rounded-lg border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-base)] p-2 text-xs italic text-[color:var(--panel-text-muted)]">
                                      Not: {log.teacherNotes}
                                    </div>
                                  )}

                                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
                                    <div>
                                      <span className="text-[color:var(--panel-text-soft)]">Davranış İşlevi:</span>{" "}
                                      <span className="font-bold text-[color:var(--panel-success-text)]">
                                        {log.inferredFunction}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-[color:var(--panel-text-soft)]">Güven Puanı:</span>{" "}
                                      <span className="font-semibold text-[color:var(--panel-text)]">
                                        %{(log.confidenceScore! * 100).toFixed(0)}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-[color:var(--panel-text-soft)]">Ölçüm:</span>{" "}
                                      <span className="text-[color:var(--panel-text)]">
                                        {log.durationSeconds > 0
                                          ? `Süre (${log.durationSeconds} sn)`
                                          : `Sıklık (${log.frequency})`}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-end justify-end gap-2 sm:flex-col">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-[color:var(--panel-danger-text)] hover:bg-[color:var(--panel-danger-bg)]"
                                    onClick={() => handleDeleteLog(log.id)}
                                    disabled={isPending}
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </DisclosureCard>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {activeTab === "reporting" && (
              <div className="grid gap-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Card padding="sm" className="flex h-28 flex-col justify-between">
                    <span className="text-xs text-[color:var(--panel-text-soft)]">Toplam Gözlem Süresi</span>
                    <span className="mt-2 text-2xl font-bold text-[color:var(--panel-text)]">
                      {activeStudent.abcLogs.length} Ders Saati
                    </span>
                    <span className="mt-1 text-[10px] text-[color:var(--panel-text-muted)]">Sistematik UDA Takibi</span>
                  </Card>
                  <Card padding="sm" className="flex h-28 flex-col justify-between">
                    <span className="text-xs text-[color:var(--panel-text-soft)]">Baskın Davranış İşlevi</span>
                    <span
                      className="mt-2 truncate text-xl font-bold text-[color:var(--panel-success-text)]"
                      title={reportData?.primaryFunction}
                    >
                      {reportData?.primaryFunction || "Yetersiz Veri"}
                    </span>
                    <span className="mt-1 text-[10px] text-[color:var(--panel-text-muted)]">
                      Güven Oranı:{" "}
                      {reportData && reportData.confidenceScore > 0
                        ? `%${Math.round(reportData.confidenceScore * 100)}`
                        : "Hesaplanamadı"}
                    </span>
                  </Card>
                  <Card padding="sm" className="flex h-28 flex-col justify-between">
                    <span className="text-xs text-[color:var(--panel-text-soft)]">Ortalama Davranış Süresi</span>
                    <span className="mt-2 text-2xl font-bold text-[color:var(--panel-text)]">
                      {reportData?.avgDuration || 0} Saniye
                    </span>
                    <span className="mt-1 text-[10px] text-[color:var(--panel-text-muted)]">Kayıt Başına Ortalama</span>
                  </Card>
                </div>

                <Card padding="md" className="space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-[color:var(--panel-border)] pb-4">
                    <SectionHeading title="RAM Sene Sonu Eğitsel Değerlendirme Davranış Raporu" />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCopyReport}
                      disabled={!reportData || reportData.totalCount === 0 || reportData.labeledCount === 0}
                      className="flex items-center gap-2"
                    >
                      <Copy className="size-4" />
                      Kopyala
                    </Button>
                  </div>

                  <div className="whitespace-pre-wrap rounded-2xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] p-5 font-sans text-sm leading-8 text-[color:var(--panel-text-muted)] select-all">
                    {reportData?.reportText}
                  </div>

                  <div className="flex gap-2 rounded-2xl border border-[color:var(--panel-success-border)] bg-[color:var(--panel-success-bg)] p-3.5 text-xs leading-relaxed text-[color:var(--panel-success-text)]">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Bu rapor metni, Uygulamalı Davranış Analizi (UDA) standartlarına göre sisteme işlenen
                      gözlemlerden otomatik olarak analiz edilerek üretilmiştir. RAM sene sonu Eğitsel
                      Değerlendirme İstek Formu davranış alanına doğrudan kopyalanıp yapıştırılabilir.
                    </span>
                  </div>
                </Card>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-[var(--panel-radius-card)] border border-dashed border-[color:var(--panel-border)] p-12 text-center text-sm text-[color:var(--panel-text-soft)]">
            <Users className="size-6" />
            Öğrenci kaydı bulunmuyor. Yukarıdaki &quot;Öğrencileri Yönet&quot; bölümünden ekleyin.
          </div>
        )}

        {activeLabelingLog && (
          <AbcLabelingModal
            log={activeLabelingLog}
            onClose={() => setActiveLabelingLog(null)}
            onSuccess={() => {
              setActiveLabelingLog(null);
              router.refresh();
            }}
          />
        )}
      </BehaviorEvaluationDisclaimerGate>
    </div>
  );
}
