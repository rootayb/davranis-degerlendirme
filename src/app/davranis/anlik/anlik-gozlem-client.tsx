"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  Square,
  Settings,
  Volume2,
  VolumeX,
  Shield,
  AlertTriangle,
  Plus,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";

import { createAbcLogAction } from "@/app/actions";
import { useActionFeedback } from "@/components/ui/action-toast";
import {
  BEHAVIOR_EVALUATION_DISCLAIMER_CONFIRM_LABEL,
  BEHAVIOR_EVALUATION_DISCLAIMER_TEXT,
  BEHAVIOR_EVALUATION_DISCLAIMER_TITLE,
  acceptBehaviorEvaluationDisclaimer,
  useBehaviorEvaluationDisclaimerAccepted,
} from "@/components/davranis/behavior-evaluation-disclaimer";

type Behavior = {
  id: string;
  name: string;
  trackingType: "duration" | "frequency";
};

type Student = {
  id: string;
  name: string;
  behaviors: Behavior[];
};

type AnlikGozlemClientProps = {
  student: Student;
};

type WindowWithWebkitAudio = Window & { webkitAudioContext?: typeof AudioContext };

export function AnlikGozlemClient({ student }: AnlikGozlemClientProps) {
  const [isPending, startTransition] = useTransition();
  const { showResult } = useActionFeedback();
  const disclaimerAccepted = useBehaviorEvaluationDisclaimerAccepted();

  const [lessonName, setLessonName] = useState("Serbest Zaman");
  const [subTopic, setSubTopic] = useState("");
  const [classSize, setClassSize] = useState<number>(5);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showConfig, setShowConfig] = useState(false);

  const [activeTimerId, setActiveTimerId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerStartRef = useRef<number | null>(null);

  // İlk 3 davranışla sınırlı: mobil dokunma arayüzünde en fazla 3 bölge gösterilir.
  const activeBehaviors = student.behaviors.slice(0, 3);

  const playBeep = (type: "frequency" | "start" | "end") => {
    if (!soundEnabled) return;
    try {
      const win = window as WindowWithWebkitAudio;
      const AudioContextCtor = window.AudioContext ?? win.webkitAudioContext;
      if (!AudioContextCtor) return;
      const audioCtx = new AudioContextCtor();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === "frequency") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
        oscillator.stop(audioCtx.currentTime + 0.15);
      } else if (type === "start") {
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(330, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        oscillator.stop(audioCtx.currentTime + 0.1);
      } else if (type === "end") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(554, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        oscillator.stop(audioCtx.currentTime + 0.25);
      }
    } catch (e) {
      console.warn("AudioContext tarayıcı tarafından engellendi veya desteklenmiyor:", e);
    }
  };

  const triggerHaptic = (pattern: number | number[]) => {
    if (typeof window !== "undefined" && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  };

  const handleFrequencyTap = (behaviorId: string) => {
    if (activeTimerId) return;

    triggerHaptic(80);
    playBeep("frequency");

    startTransition(async () => {
      const result = await createAbcLogAction({
        studentId: student.id,
        behaviorId,
        frequency: 1,
        durationSeconds: 0,
        lessonName: lessonName || null,
        subTopic: subTopic || null,
        classSize: classSize || null,
        timestamp: new Date().toISOString(),
      });

      if (!result.success) {
        showResult(result, { errorTitle: "Loglama Başarısız" });
      }
    });
  };

  const handleDurationStart = (behaviorId: string) => {
    if (activeTimerId) return;

    triggerHaptic([40, 30, 40]);
    playBeep("start");

    setActiveTimerId(behaviorId);
    setElapsedSeconds(0);
    timerStartRef.current = Date.now();

    timerIntervalRef.current = setInterval(() => {
      if (timerStartRef.current) {
        setElapsedSeconds(Math.round((Date.now() - timerStartRef.current) / 1000));
      }
    }, 1000);
  };

  const handleDurationRelease = (behaviorId: string) => {
    if (activeTimerId !== behaviorId) return;

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    const duration = elapsedSeconds;
    setActiveTimerId(null);
    setElapsedSeconds(0);
    timerStartRef.current = null;

    triggerHaptic(150);
    playBeep("end");

    if (duration < 1) {
      return;
    }

    startTransition(async () => {
      const result = await createAbcLogAction({
        studentId: student.id,
        behaviorId,
        frequency: 1,
        durationSeconds: duration,
        lessonName: lessonName || null,
        subTopic: subTopic || null,
        classSize: classSize || null,
        timestamp: new Date().toISOString(),
      });

      if (!result.success) {
        showResult(result, { errorTitle: "Loglama Başarısız" });
      }
    });
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Bilimsel kullanım uyarısı onaylanmadan veri girişi ekranı kullanılamaz;
  // dashboard'daki gate ile aynı localStorage bayrağını paylaşır.
  if (!disclaimerAccepted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black p-6 text-center text-white">
        <div className="mb-6 flex size-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70">
          <FlaskConical className="size-8" />
        </div>
        <h2 className="mb-2 text-xl font-bold">{BEHAVIOR_EVALUATION_DISCLAIMER_TITLE}</h2>
        <p className="mb-8 max-w-md text-sm leading-relaxed text-neutral-400">
          {BEHAVIOR_EVALUATION_DISCLAIMER_TEXT}
        </p>
        <button
          onClick={acceptBehaviorEvaluationDisclaimer}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-black shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-600"
        >
          <ShieldCheck className="size-4" />
          {BEHAVIOR_EVALUATION_DISCLAIMER_CONFIRM_LABEL}
        </button>
      </div>
    );
  }

  if (activeBehaviors.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black p-6 text-center text-white">
        <div className="mb-6 flex size-16 animate-bounce items-center justify-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-500">
          <AlertTriangle className="size-8" />
        </div>
        <h2 className="mb-2 text-xl font-bold">Davranış Tanımlanmamış</h2>
        <p className="mb-8 max-w-sm text-sm leading-relaxed text-neutral-400">
          {student.name} için henüz sisteme hedef davranış tanımlanmamış. Veri girişi arayüzünü
          kullanabilmek için önce davranış profili oluşturmalısınız.
        </p>
        <Link
          href={`/davranis?studentId=${student.id}`}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-black shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-600"
        >
          <Plus className="size-4" />
          Hedef Davranış Ekle
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen select-none flex-col overflow-hidden bg-black font-sans text-white">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-neutral-950 px-4 py-3">
        <Link
          href={`/davranis?studentId=${student.id}`}
          className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Geri Dön
        </Link>
        <div className="text-center">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Veri Girişi
          </span>
          <span className="text-xs font-bold text-white">{student.name}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSoundEnabled(!soundEnabled)} className="text-neutral-400 hover:text-white">
            {soundEnabled ? (
              <Volume2 className="size-4 text-emerald-400" />
            ) : (
              <VolumeX className="size-4 text-neutral-600" />
            )}
          </button>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`text-neutral-400 transition hover:text-white ${showConfig ? "rotate-45 text-emerald-400" : ""}`}
          >
            <Settings className="size-4" />
          </button>
        </div>
      </header>

      {showConfig && (
        <div className="grid shrink-0 grid-cols-2 gap-3 border-b border-white/10 bg-neutral-950 p-4 text-xs">
          <div className="col-span-2 text-[9px] font-bold uppercase tracking-wider text-neutral-400">
            Sınıf & Ders Bağlamı
          </div>
          <div>
            <label className="mb-1 block text-neutral-500">Ders Adı</label>
            <input
              type="text"
              value={lessonName}
              onChange={(e) => setLessonName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-neutral-900 p-2 text-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-neutral-500">Alt Konu (Opsiyonel)</label>
            <input
              type="text"
              value={subTopic}
              onChange={(e) => setSubTopic(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-neutral-900 p-2 text-white focus:outline-none"
              placeholder="Örn: Kesirler"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-neutral-500">Sınıf Mevcudu</label>
            <input
              type="number"
              value={classSize}
              onChange={(e) => setClassSize(parseInt(e.target.value, 10) || 0)}
              className="w-full rounded-lg border border-white/10 bg-neutral-900 p-2 text-white focus:outline-none"
            />
          </div>
        </div>
      )}

      {activeTimerId && (
        <div className="flex shrink-0 animate-pulse items-center justify-between border-b border-red-500/20 bg-red-950/90 px-4 py-2 font-mono text-xs text-red-200">
          <span className="flex items-center gap-1.5 font-bold">
            <Square className="size-3.5 fill-red-500 stroke-none" />
            SÜRE KAYDEDİLİYOR...
          </span>
          <span className="text-sm font-bold">{elapsedSeconds} sn</span>
        </div>
      )}

      <div
        className={`grid flex-1 bg-black ${
          activeBehaviors.length === 1
            ? "grid-rows-1"
            : activeBehaviors.length === 2
              ? "grid-rows-2"
              : "grid-rows-3"
        }`}
      >
        {activeBehaviors.map((behavior, index) => {
          const isCurrentTimer = activeTimerId === behavior.id;
          const isOtherTimerActive = activeTimerId !== null && activeTimerId !== behavior.id;

          const colors = [
            "border-red-500/20 bg-red-500/[0.005] active:bg-red-500/[0.03]",
            "border-amber-500/20 bg-amber-500/[0.005] active:bg-amber-500/[0.03]",
            "border-blue-500/20 bg-blue-500/[0.005] active:bg-blue-500/[0.03]",
          ];

          return (
            <div
              key={behavior.id}
              className={`relative flex cursor-pointer touch-none flex-col items-center justify-center border-b border-white/5 p-6 text-center transition-all ${
                colors[index % colors.length]
              } ${isCurrentTimer ? "border-red-500/40 bg-red-500/10" : ""} ${
                isOtherTimerActive ? "pointer-events-none opacity-30" : ""
              }`}
              onMouseDown={() => {
                if (behavior.trackingType === "duration") {
                  handleDurationStart(behavior.id);
                } else {
                  handleFrequencyTap(behavior.id);
                }
              }}
              onMouseUp={() => {
                if (behavior.trackingType === "duration") {
                  handleDurationRelease(behavior.id);
                }
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                if (behavior.trackingType === "duration") {
                  handleDurationStart(behavior.id);
                } else {
                  handleFrequencyTap(behavior.id);
                }
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                if (behavior.trackingType === "duration") {
                  handleDurationRelease(behavior.id);
                }
              }}
            >
              <div className="absolute top-3 left-4 text-[10px] font-bold uppercase tracking-widest text-neutral-600">
                Zon 0{index + 1}
              </div>

              <h2 className="max-w-[80%] select-none text-xl font-bold tracking-wide text-white uppercase">
                {behavior.name}
              </h2>

              <span
                className={`mt-2 rounded-full px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                  behavior.trackingType === "duration"
                    ? "border border-red-500/20 bg-red-500/10 text-red-400"
                    : "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                }`}
              >
                {behavior.trackingType === "duration" ? "Süre (Dokun & Tut)" : "Sıklık (Dokun)"}
              </span>

              {behavior.trackingType === "duration" && (
                <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-neutral-400">
                  <Play className={`size-3 ${isCurrentTimer ? "fill-red-500 text-red-500" : ""}`} />
                  <span>{isCurrentTimer ? "Parmak Ekrandayken Kaydediliyor..." : "Başlatmak İçin Basılı Tut"}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="flex shrink-0 select-none items-center justify-center gap-2 border-t border-white/10 bg-neutral-950 px-4 py-2.5 text-[10px] uppercase tracking-wider text-neutral-500">
        <Shield className="size-3 text-emerald-500/50" />
        <span>Veri Girişi: Cihaza bakmadan dokunabilirsiniz.</span>
      </footer>
    </div>
  );
}
