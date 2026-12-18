"use client";

import type { VoiceConversation } from "@elevenlabs/client";
import { useCallback, useEffect, useRef, useState } from "react";
// agents.json stays at the root: it is the ElevenLabs agents CLI layout, and this is the fallback agent id.
import agents from "../../agents.json";
import type { Lang } from "@/lib/i18n";

type Status = "idle" | "connecting" | "listening" | "talking" | "error";

const fallbackAgentId = agents.agents[0]?.id ?? "";
const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID ?? fallbackAgentId;

const loadClient = () => import("@elevenlabs/client");

const copy: Record<Lang, Record<Status | "noMic" | "busy", [string, string]>> = {
  en: {
    idle: ["Talk to me", "Tap to ask me anything, in my own voice"],
    connecting: ["Connecting…", "Allow the microphone to start"],
    listening: ["Listening", "Tap to end the conversation"],
    talking: ["Joan is talking", "Tap to end the conversation"],
    error: ["Voice unavailable", "The voice session could not start."],
    noMic: ["", "This browser does not expose microphone access. Try Safari, Chrome or Firefox over HTTPS."],
    busy: ["", "Joan's voice is busy right now. Try again in a moment."],
  },
  es: {
    idle: ["Hablá conmigo", "Tocá para preguntarme lo que quieras, con mi propia voz"],
    connecting: ["Conectando…", "Permití el micrófono para empezar"],
    listening: ["Escuchando", "Tocá para terminar la charla"],
    talking: ["Joan está hablando", "Tocá para terminar la charla"],
    error: ["Voz no disponible", "No se pudo iniciar la sesión de voz."],
    noMic: ["", "Este navegador no da acceso al micrófono. Probá con Safari, Chrome o Firefox por HTTPS."],
    busy: ["", "La voz de Joan está ocupada. Probá de nuevo en un rato."],
  },
};

export function VoiceOrb({ lang }: { lang: Lang }) {
  const text = copy[lang];
  const conversationRef = useRef<VoiceConversation | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [detail, setDetail] = useState<string | null>(null);
  const open = status === "listening" || status === "talking";

  const fail = useCallback((message: string) => {
    conversationRef.current = null;
    setDetail(message);
    setStatus("error");
  }, []);

  const endConversation = useCallback(async () => {
    const current = conversationRef.current;
    conversationRef.current = null;
    try {
      await current?.endSession();
    } catch {
    } finally {
      setStatus("idle");
    }
  }, []);

  const handleActivate = useCallback(async () => {
    if (status === "connecting") return;
    if (open) {
      await endConversation();
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      fail(text.noMic[1]);
      return;
    }

    setDetail(null);
    setStatus("connecting");

    try {
      const { Conversation } = await loadClient();
      const conversation = await Conversation.startSession({
        agentId,
        connectionType: "webrtc",
        overrides: { agent: { language: lang } },
        onConnect: () => setStatus("listening"),
        onDisconnect: () => {
          conversationRef.current = null;
          setStatus("idle");
        },
        onError: (message) => fail(typeof message === "string" ? message : text.error[1]),
        onModeChange: ({ mode }) => {
          if (mode === "speaking") setStatus("talking");
          else if (mode === "listening") setStatus("listening");
        },
      });
      conversationRef.current = conversation as VoiceConversation;
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      const isRateLimit = ["limit", "capacity", "concurrent", "429"].some((k) => msg.includes(k));
      fail(isRateLimit ? text.busy[1] : msg || text.error[1]);
    }
  }, [status, open, endConversation, fail, text, lang]);

  useEffect(() => {
    return () => {
      const current = conversationRef.current;
      conversationRef.current = null;
      void current?.endSession().catch(() => {});
    };
  }, []);

  const [t1, t2] = text[status];
  const state = status === "listening" ? " listening" : status === "talking" ? " speaking" : "";

  return (
    <button
      type="button"
      className="orb-row"
      onClick={() => void handleActivate()}
      onPointerEnter={() => void loadClient().catch(() => {})}
      onFocus={() => void loadClient().catch(() => {})}
      aria-pressed={open}
      disabled={!agentId}
    >
      <span className={`orb${state}`} aria-hidden="true">
        <span className="ring" />
        <span className="ring r2" />
        <span className="halo" />
        <span className="face" />
      </span>
      <span className="talk" aria-live="polite">
        <span className="t1">{t1}</span>
        <span className="t2">{status === "error" && detail ? detail : t2}</span>
      </span>
    </button>
  );
}
