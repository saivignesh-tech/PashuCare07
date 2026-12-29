"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { LanguageCode } from "@/types/pashucare";

const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  ta: "ta-IN",
  te: "te-IN",
  hi: "hi-IN",
};

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  compact?: boolean;
  className?: string;
}

export function VoiceInputButton({
  onTranscript,
  compact = false,
  className = "",
}: VoiceInputButtonProps) {
  const { language, t } = useLanguage();
  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    const id = setTimeout(() => {
      setIsSupported(Boolean(getSpeechRecognitionCtor()));
    }, 0);
    return () => {
      clearTimeout(id);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const toggleListening = () => {
    if (!isSupported) return;

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    try {
      const recognition = new Ctor();
      recognition.lang = SPEECH_LANG_MAP[language];
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i]?.[0]?.transcript?.trim();
          if (item) chunks.push(item);
        }
        const combined = chunks.join(" ").trim();
        if (combined) {
          onTranscriptRef.current(combined);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        title={t("voice.unsupported")}
        aria-label={t("voice.unsupported")}
        className={`inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-[11px] font-medium text-slate-400 ${className}`}
      >
        <MicOff className="h-3.5 w-3.5 shrink-0" />
        {!compact && <span className="hidden sm:inline">{t("voice.tapToSpeak")}</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleListening}
      title={isListening ? t("voice.listening") : t("voice.tapToSpeak")}
      aria-label={isListening ? t("voice.listening") : t("voice.tapToSpeak")}
      aria-pressed={isListening}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all ${
        isListening
          ? "animate-pulse border-[#DC2626] bg-red-50 text-[#DC2626]"
          : "border-emerald-200 bg-emerald-50 text-[#14532D] hover:bg-emerald-100"
      } ${className}`}
    >
      <Mic className="h-3.5 w-3.5 shrink-0" />
      {(!compact || isListening) && (
        <span>
          {isListening ? t("voice.listening") : t("voice.tapToSpeak")}
        </span>
      )}
    </button>
  );
}
