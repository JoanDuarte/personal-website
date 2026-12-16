"use client";

import type { VoiceConversation } from "@elevenlabs/client";
import { useCallback, useEffect, useRef, useState } from "react";
// agents.json stays at the root: it is the ElevenLabs agents CLI layout, and this is the fallback agent id.
import agents from "../../agents.json";

type Status = "idle" | "connecting" | "listening" | "talking" | "error";

const fallbackAgentId = agents.agents[0]?.id ?? "";
const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID ?? fallbackAgentId;

const loadClient = () => import("@elevenlabs/client");

const copy: Record<Status, [string, string]> = {
  idle: ["Talk to me", "Tap to ask me anything, in my own voice"],
  connecting: ["Connecting…", "Allow the microphone to start"],
  listening: ["Listening", "Tap to end the conversation"],
  talking: ["Joan is talking", "Tap to end the conversation"],
  error: ["Voice unavailable", "The voice session could not start."],
};

export function VoiceOrb() {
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
      fail("This browser does not expose microphone access. Try Safari, Chrome or Firefox over HTTPS.");
      return;
    }

    setDetail(null);
    setStatus("connecting");

    try {
      const { Conversation } = await loadClient();
      const conversation = await Conversation.startSession({
        agentId,
        connectionType: "webrtc",
        onConnect: () => setStatus("listening"),
        onDisconnect: () => {
          conversationRef.current = null;
          setStatus("idle");
        },
        onError: (message) => fail(typeof message === "string" ? message : "The voice session could not start."),
        onModeChange: ({ mode }) => {
          if (mode === "speaking") setStatus("talking");
          else if (mode === "listening") setStatus("listening");
        },
      });
      conversationRef.current = conversation as VoiceConversation;
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      const isRateLimit = ["limit", "capacity", "concurrent", "429"].some((k) => msg.includes(k));
      fail(isRateLimit ? "Joan's voice is busy right now. Try again in a moment." : msg || "The voice session could not start.");
    }
  }, [status, open, endConversation, fail]);

  useEffect(() => {
    return () => {
      const current = conversationRef.current;
      conversationRef.current = null;
      void current?.endSession().catch(() => {});
    };
  }, []);

  const [t1, t2] = copy[status];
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
