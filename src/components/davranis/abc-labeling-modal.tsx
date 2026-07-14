"use client";

import { useState, useTransition } from "react";
import { X, Check, Clipboard } from "lucide-react";

import { labelAbcLogAction } from "@/app/actions";
import { useActionFeedback } from "@/components/ui/action-toast";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/ui/field";
import { ANTECEDENTS, CONSEQUENCES } from "@/lib/abc-engine";

type AbcLog = {
  id: string;
  studentId: string;
  behavior: {
    name: string;
  };
  timestamp: Date | string;
  durationSeconds: number;
  frequency: number;
  lessonName: string | null;
  subTopic: string | null;
  classSize: number | null;
  antecedentTag: string | null;
  consequenceTag: string | null;
  teacherNotes: string | null;
};

type AbcLabelingModalProps = {
  log: AbcLog;
  onClose: () => void;
  onSuccess: () => void;
};

export function AbcLabelingModal({ log, onClose, onSuccess }: AbcLabelingModalProps) {
  const [isPending, startTransition] = useTransition();
  const { showResult } = useActionFeedback();

  const [selectedAntecedent, setSelectedAntecedent] = useState(log.antecedentTag || "");
  const [selectedConsequence, setSelectedConsequence] = useState(log.consequenceTag || "");
  const [notes, setNotes] = useState(log.teacherNotes || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAntecedent || !selectedConsequence) return;

    const antecedentObj = ANTECEDENTS.find((a) => a.tag === selectedAntecedent);
    const consequenceObj = CONSEQUENCES.find((c) => c.tag === selectedConsequence);

    if (!antecedentObj || !consequenceObj) return;

    startTransition(async () => {
      const result = await labelAbcLogAction({
        id: log.id,
        antecedentTag: selectedAntecedent,
        antecedentDisplay: antecedentObj.displayName,
        consequenceTag: selectedConsequence,
        consequenceDisplay: consequenceObj.displayName,
        teacherNotes: notes.trim() || null,
      });

      showResult(result, {
        successTitle: "Kayıt Yorumlandı",
        errorTitle: "Hata",
      });

      if (result.success) {
        onSuccess();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-[700px] flex-col gap-6 overflow-y-auto rounded-3xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-elevated)] p-6 text-[color:var(--panel-text)] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[color:var(--panel-border)] pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-[color:var(--panel-text)]">
              <Clipboard className="size-5 text-[color:var(--panel-success-text)]" />
              ABC Bağlamsal Yorumlama (Gün Sonu)
            </h2>
            <p className="mt-1 text-xs text-[color:var(--panel-text-muted)]">
              Gözlem anındaki tetikleyici (A) ve sonrasındaki tepkiyi (C) kodlayarak davranış işlevini analiz edin.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[color:var(--panel-text-muted)] transition hover:bg-[color:var(--panel-bg-hover)] hover:text-[color:var(--panel-text)]"
            disabled={isPending}
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] p-4 text-xs text-[color:var(--panel-text-muted)]">
          <div>
            <div className="text-[9px] font-medium uppercase tracking-wider text-[color:var(--panel-text-soft)]">
              Gözlenen Davranış
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[color:var(--panel-text)]">
              {log.behavior.name}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-medium uppercase tracking-wider text-[color:var(--panel-text-soft)]">
              Tarih & Saat
            </div>
            <div className="mt-0.5 text-sm text-[color:var(--panel-text)]">
              {new Date(log.timestamp).toLocaleString("tr-TR", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </div>
          </div>
          {log.lessonName && (
            <div>
              <div className="text-[9px] font-medium uppercase tracking-wider text-[color:var(--panel-text-soft)]">
                Ders / Konu
              </div>
              <div className="mt-0.5 text-sm text-[color:var(--panel-text)]">
                {log.lessonName} {log.subTopic ? `(${log.subTopic})` : ""}
              </div>
            </div>
          )}
          <div>
            <div className="text-[9px] font-medium uppercase tracking-wider text-[color:var(--panel-text-soft)]">
              Süreç Metrikleri
            </div>
            <div className="mt-0.5 text-sm text-[color:var(--panel-text)]">
              {log.durationSeconds > 0 ? `Süre: ${log.durationSeconds} sn` : `Sıklık: ${log.frequency} adet`}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6">
          <Field
            label="1. Davranış Öncesi / Tetikleyici (Antecedent - A)"
            hint="Davranışın ortaya çıkmasından hemen önceki durum veya tetikleyici nedir?"
          >
            <div className="mt-2 grid gap-2">
              {ANTECEDENTS.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setSelectedAntecedent(item.tag)}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left text-xs transition ${
                    selectedAntecedent === item.tag
                      ? "border-[color:var(--panel-success-border)] bg-[color:var(--panel-success-bg)] font-medium text-[color:var(--panel-success-text)]"
                      : "border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] text-[color:var(--panel-text-muted)] hover:bg-[color:var(--panel-bg-hover)]"
                  }`}
                  disabled={isPending}
                >
                  <span
                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${
                      selectedAntecedent === item.tag
                        ? "border-[color:var(--panel-success-text)] bg-[color:var(--panel-success-text)] text-[color:var(--panel-bg-base)]"
                        : "border-[color:var(--panel-border-strong)]"
                    }`}
                  >
                    {selectedAntecedent === item.tag && <Check className="size-2.5 stroke-[4px]" />}
                  </span>
                  <span>{item.displayName}</span>
                </button>
              ))}
            </div>
          </Field>

          <Field
            label="2. Davranış Sonrası / Tepki (Consequence - C)"
            hint="Davranış gerçekleştiğinde ortama veya öğrenciye verilen tepki ne oldu?"
          >
            <div className="mt-2 grid gap-2">
              {CONSEQUENCES.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setSelectedConsequence(item.tag)}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left text-xs transition ${
                    selectedConsequence === item.tag
                      ? "border-[color:var(--panel-success-border)] bg-[color:var(--panel-success-bg)] font-medium text-[color:var(--panel-success-text)]"
                      : "border-[color:var(--panel-border)] bg-[color:var(--panel-bg-soft)] text-[color:var(--panel-text-muted)] hover:bg-[color:var(--panel-bg-hover)]"
                  }`}
                  disabled={isPending}
                >
                  <span
                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${
                      selectedConsequence === item.tag
                        ? "border-[color:var(--panel-success-text)] bg-[color:var(--panel-success-text)] text-[color:var(--panel-bg-base)]"
                        : "border-[color:var(--panel-border-strong)]"
                    }`}
                  >
                    {selectedConsequence === item.tag && <Check className="size-2.5 stroke-[4px]" />}
                  </span>
                  <span>{item.displayName}</span>
                </button>
              ))}
            </div>
          </Field>

          <Field label="3. Ek Gözlem Notları" hint="Olay anına dair diğer gözlemlerinizi veya detayları not alın.">
            <textarea
              className={inputClassName()}
              rows={3}
              placeholder="Öğrencinin anlık ruh hali, ortamdaki diğer kişiler vb. detaylar..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isPending}
              maxLength={1000}
            />
          </Field>

          <div className="flex items-center justify-end gap-3 border-t border-[color:var(--panel-border)] pt-4">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              İptal
            </Button>
            <Button
              type="submit"
              disabled={isPending || !selectedAntecedent || !selectedConsequence}
              className="flex items-center gap-2"
            >
              Analiz Et ve Kaydet
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
