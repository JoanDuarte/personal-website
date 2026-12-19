"use client";

import type { VoiceConversation } from "@elevenlabs/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
// agents.json stays at the root: it is the ElevenLabs agents CLI layout, and this is the fallback agent id.
import agents from "../../agents.json";
import type { Lang } from "@/lib/i18n";
import { play, setCall } from "@/lib/sound";

type Status = "idle" | "connecting" | "listening" | "talking" | "error";

const fallbackAgentId = agents.agents[0]?.id ?? "";
const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID ?? fallbackAgentId;

const loadClient = () => import("@elevenlabs/client");

const BARS = 14;

const copy = {
  en: {
    idle: ["Talk to me", "Tap to ask me anything, in my own voice"],
    tapToEnd: "Tap to end the conversation",
    connecting: "Connecting…",
    listening: "Listening",
    talking: "Joan is speaking",
    allowMic: "Allow the microphone",
    end: "End",
    close: "Close",
    bar: "Call with Joan's voice",
    error: "The call could not start.",
    dropped: "The call dropped.",
    noMic: "This browser has no microphone access.",
    denied: "Microphone blocked. Allow it to talk.",
    busy: "Joan's voice is busy. Try again soon.",
  },
  es: {
    idle: ["Hablá conmigo", "Tocá para preguntarme lo que quieras, con mi propia voz"],
    tapToEnd: "Tocá para terminar la charla",
    connecting: "Conectando…",
    listening: "Escuchando",
    talking: "Joan está hablando",
    allowMic: "Permití el micrófono",
    end: "Cortar",
    close: "Cerrar",
    bar: "Llamada con la voz de Joan",
    error: "No se pudo iniciar la llamada.",
    dropped: "Se cortó la llamada.",
    noMic: "Este navegador no da acceso al micrófono.",
    denied: "Micrófono bloqueado. Permitilo para hablar.",
    busy: "La voz de Joan está ocupada. Probá en un rato.",
  },
} satisfies Record<Lang, unknown>;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// The photo with its silver halo and "Talk to me", all one button, starts a
// call with the ElevenLabs agent in Joan's voice; tapping it again ends it.
// The call itself lives in a bar fixed to the bottom of the screen, so the
// page can be read during it.
export function VoiceOrb({ lang }: { lang: Lang }) {
  const text = copy[lang];
  const conversationRef = useRef<VoiceConversation | null>(null);
  // Each call gets a number; End bumps it, so a session that finishes opening
  // after End is closed at once and its events are ignored.
  const callRef = useRef(0);
  const waveRef = useRef<HTMLSpanElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [detail, setDetail] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const live = status === "listening" || status === "talking";

  const fail = useCallback((message: string) => {
    const current = conversationRef.current;
    conversationRef.current = null;
    void current?.endSession().catch(() => {});
    setDetail(message);
    setStatus("error");
  }, []);

  const end = useCallback(async () => {
    callRef.current++;
    const current = conversationRef.current;
    conversationRef.current = null;
    setStatus("idle");
    setDetail(null);
    try {
      await current?.endSession();
    } catch {}
  }, []);

  // Ending from the orb or End: the end sound plays once the session is closed.
  const hangUp = useCallback(async () => {
    await end();
    setCall(false);
    play("end");
  }, [end]);

  const toggle = useCallback(async () => {
    if (status === "connecting" || live) return hangUp();
    play("start");
    setCall(true);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      fail(text.noMic);
      return;
    }
    setDetail(null);
    setStartedAt(null);
    setSeconds(0);
    setStatus("connecting");
    const call = ++callRef.current;
    const mine = () => callRef.current === call;
    try {
      const { Conversation } = await loadClient();
      const conversation = await Conversation.startSession({
        agentId,
        connectionType: "webrtc",
        overrides: { agent: { language: lang } },
        onConnect: () => {
          if (!mine()) return;
          setStartedAt(Date.now());
          setStatus("listening");
        },
        onDisconnect: (details) => {
          if (!mine()) return;
          if (details.reason === "error") return fail(text.dropped);
          conversationRef.current = null;
          setStatus((s) => (s === "error" ? s : "idle"));
        },
        onError: () => mine() && fail(text.error),
        onModeChange: ({ mode }) => {
          if (!mine()) return;
          if (mode === "speaking") setStatus("talking");
          else if (mode === "listening") setStatus("listening");
        },
      });
      if (mine()) conversationRef.current = conversation as VoiceConversation;
      else void conversation.endSession().catch(() => {});
    } catch (error) {
      if (!mine()) return;
      const name = error instanceof Error ? error.name : "";
      const msg = error instanceof Error ? error.message : "";
      if (name === "NotAllowedError" || /permission|not allowed/i.test(msg)) fail(text.denied);
      else if (["limit", "capacity", "concurrent", "429"].some((k) => msg.includes(k))) fail(text.busy);
      else fail(text.error);
    }
  }, [status, live, hangUp, fail, text, lang]);

  // The UI sounds stay quiet while a call is connecting or open.
  useEffect(() => {
    setCall(status === "connecting" || live);
    return () => setCall(false);
  }, [status, live]);

  // The timer, from the moment the agent answers.
  useEffect(() => {
    if (!live || startedAt === null) return;
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [live, startedAt]);

  // The waveform: the frequencies of Joan's voice while he speaks, written
  // straight to the bars every frame. Over WebRTC the SDK has no analyser for
  // the microphone, so while he listens the bars rest. Still under reduced
  // motion.
  useEffect(() => {
    const wave = waveRef.current;
    if (status !== "talking" || !wave || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bars = Array.from(wave.children) as HTMLElement[];
    let frame = 0;
    const draw = () => {
      const c = conversationRef.current;
      if (c) {
        const data = c.getOutputByteFrequencyData();
        // Speech sits in the lower part of the spectrum: spread its first third over the bars.
        const span = Math.max(1, Math.floor(data.length / 3 / BARS));
        bars.forEach((bar, i) => {
          let sum = 0;
          for (let k = 0; k < span; k++) sum += data[i * span + k] ?? 0;
          bar.style.transform = `scaleY(${0.15 + 0.85 * Math.min(1, sum / span / 200)})`;
        });
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      bars.forEach((bar) => (bar.style.transform = ""));
    };
  }, [status]);

  useEffect(() => () => void end(), [end]);

  const orbState = status === "listening" ? " listening" : status === "talking" ? " speaking" : "";
  const label =
    status === "error"
      ? detail
      : status === "connecting"
        ? text.connecting
        : status === "talking"
          ? text.talking
          : text.listening;
  const sub = status === "connecting" ? text.allowMic : live ? clock(seconds) : null;

  return (
    <>
      <button
        type="button"
        className="orb-row"
        onClick={() => void toggle()}
        onPointerEnter={() => void loadClient().catch(() => {})}
        onFocus={() => void loadClient().catch(() => {})}
        aria-pressed={status !== "idle" && status !== "error"}
        disabled={!agentId}
      >
        <span className={`orb${orbState}`} aria-hidden="true">
          <span className="ring" />
          <span className="ring r2" />
          <span className="halo" />
          <span className="face" />
        </span>
        <span className="talk">
          <span className="t1">{text.idle[0]}</span>
          <span className="t2">{status === "idle" || status === "error" ? text.idle[1] : text.tapToEnd}</span>
        </span>
      </button>
      {status !== "idle" &&
        createPortal(
          <div className={`callbar${status === "error" ? " failed" : ""}`} role="region" aria-label={text.bar}>
            <span className="face" aria-hidden="true" />
            <span className="state">
              <span className="s1" aria-live="polite">
                {label}
              </span>
              {sub && <span className="s2">{sub}</span>}
            </span>
            {status !== "error" && (
              <span ref={waveRef} className="wave" aria-hidden="true">
                {Array.from({ length: BARS }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            )}
            <button type="button" className={status === "error" ? "close" : "end"} onClick={() => void (status === "error" ? end() : hangUp())}>
              {status === "error" ? text.close : text.end}
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
