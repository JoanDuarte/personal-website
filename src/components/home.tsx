import bio from "@/data/bio.json";
import { Facts } from "@/components/facts";
import { VoiceStage } from "@/components/voice-stage";

const social = [
  { label: "GitHub", href: "https://github.com/JoanDuarte" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/joanmateoduarte/" },
  { label: "X", href: "https://x.com/jotyduarte" },
];

// The entrance order, top to bottom: the orb block is 0 (VoiceStage, no --i),
// then the name, the line, the five fact rows and the socials. See .reveal in
// globals.css.
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Home() {
  return (
    <main className="relative flex h-dvh items-center overflow-hidden px-6 text-[15px] leading-[1.6] max-[480px]:text-[14px]">
      <div className="vignette relative mx-auto w-full max-w-[560px]">
        <VoiceStage />

        <h1
          style={order(1)}
          className="reveal mb-1 text-center text-[22px] font-medium tracking-[-0.01em]"
        >
          {bio.name}
        </h1>
        <p
          style={order(2)}
          className="reveal mx-auto mb-9 max-w-[420px] text-center text-text-secondary"
        >
          {bio.positioning}
        </p>

        <Facts first={3} />

        <nav style={order(8)} className="reveal flex flex-wrap justify-center gap-[18px]">
          {social.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="text-text-tertiary underline decoration-text-tertiary underline-offset-[3px] hover:text-text-secondary hover:decoration-primary"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </div>
    </main>
  );
}
