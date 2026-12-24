import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
import { Controls } from "@/components/controls";
import { Pill } from "@/components/pill";
import { Place } from "@/components/place";
import { VoiceOrb } from "@/components/voice-orb";
import { dayLabel, getCalendar } from "@/lib/contributions";
import { alternates, isLang, type Lang, localePath, ui } from "@/lib/i18n";
import { getPosts } from "@/lib/posts";

export const revalidate = 21600;

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { alternates: alternates(lang, "/") } : {};
}

// Every pill on the landing, with its card in the page's language. Links go to
// the site's version in the page's language when it has one: Stevay and Catherby (/en),
// Flare (/es), Clikan's App Store page (the Argentine store for Spanish), Chess.com (/es).
function pills(lang: Lang) {
  const t = ui[lang];
  const en = lang === "en";
  const p = (props: Omit<React.ComponentProps<typeof Pill>, "lang">) => <Pill lang={lang} {...props} />;
  return {
    inception: p({ logo: "inception.png", name: "Inception Crypto", card: { meta: "2020–2026", text: en ? "150 Bitcoin miners. They paid for everything after." : "150 mineros de Bitcoin. Pagaron todo lo que vino después." } }),
    dl3arn: p({ href: "https://dl3arn.vercel.app", logo: "dl3arn.png", name: "DL3ARN", closed: true, card: { status: "closed", meta: "2022–2024", text: en ? "Turn credentials into digital ones anyone can verify." : "Pasá credenciales a digitales que cualquiera puede verificar.", cta: t.site } }),
    stevay: p({ href: en ? "https://stevay.com/en" : "https://stevay.com", logo: "stevay.svg", name: "Stevay", card: { meta: en ? "Software studio · since 2025" : "Estudio de software · desde 2025", text: en ? "Custom software, automation and AI agents for Argentine companies. With Franco Quattroqui, since 2025." : "Software a medida, automatización y agentes de IA para empresas argentinas. Con Franco Quattroqui, desde 2025.", cta: t.site } }),
    catherby: p({ href: en ? "https://catherby.app/en" : "https://catherby.app", logo: "catherby.png", name: "Catherby", live: true, card: { status: "live", meta: en ? "Main product" : "Producto principal", text: en ? "Agents that run a farm's back office: sales, stock, partners, payroll. They ask before they move money." : "Agentes que llevan la administración de un campo: ventas, stock, socios, sueldos. Preguntan antes de mover plata.", cta: t.site } }),
    flare: p({ href: en ? "https://heyflare.app" : "https://heyflare.app/es", logo: "heyflare.png", name: "Flare", live: true, card: { status: "live", meta: en ? "iOS and Android · #3 on Product Hunt" : "iOS y Android · #3 en Product Hunt", text: en ? "Say what's going on with you, and your closest friends hear it. #3 on Product Hunt." : "Contá qué te está pasando y lo escuchan tus amigos más cercanos. #3 en Product Hunt.", cta: t.site } }),
    clikan: p({ href: `https://apps.apple.com/${en ? "us" : "ar"}/app/clikan-capture-your-real-life/id6754784652`, logo: "clikan.png", name: "Clikan", closed: true, card: { status: "closed", meta: "2025", text: en ? "An app to save real moments." : "Una app para guardar momentos reales.", cta: t.appStore } }),
    verelyn: p({ href: "https://verelyn.com", logo: "verelyn.png", name: "Verelyn", closed: true, card: { status: "closed", meta: "2026", text: en ? "News briefings with sources, for your AI assistant or your inbox. I closed it and left the site up only as a demo." : "Resúmenes de noticias con fuentes, para tu asistente de IA o tu mail. Lo cerré y dejé el sitio solo como demo.", cta: t.site } }),
    prive: p({ href: "https://heyprive.com", logo: "heyprive.png", name: "Privé", closed: true, card: { status: "closed", meta: "2026", text: en ? "Sell and get paid through Telegram, with Mercado Pago. I closed it and left the site up only as a demo." : "Vendé y cobrá por Telegram, con Mercado Pago. Lo cerré y dejé el sitio solo como demo.", cta: t.site } }),
    aequsy: p({ href: "https://aequsy.vercel.app", logo: "aequsy.png", name: "Aequsy", closed: true, card: { status: "closed", meta: "2025", text: en ? "Prize draws for life goals, verified on-chain." : "Sorteos para metas de vida, verificados on-chain.", cta: t.site } }),
    cortineria: p({ href: "https://lacortineriadeco.com", logo: "lacortineriadeco.png", name: "La Cortinería", card: { status: "client", text: en ? "Quote blinds and awnings online at showroom prices." : "Cotizá cortinas y toldos online a precio de showroom.", cta: t.site } }),
    obraya: p({ href: "https://obraya-swart.vercel.app", logo: "obraya.svg", name: "ObraYa", card: { status: "client", text: en ? "Contractors describe the job on WhatsApp and get a quote back." : "Los contratistas cuentan el trabajo por WhatsApp y reciben un presupuesto.", cta: t.site } }),
    duamak: p({ href: "https://duamak.com.ar", logo: "duamak-mark.png", name: "Duamak", card: { status: "client", text: en ? "A construction company. Website, ERP integration and ads." : "Una constructora. Sitio web, integración con el ERP y publicidad.", cta: t.site } }),
    lcChecker: p({ href: "https://github.com/JoanDuarte/lc-checker", logo: "github.png", name: "lc-checker", card: { status: "oss", text: en ? "Checks a letter of credit against its shipping documents." : "Revisa una carta de crédito contra sus documentos de embarque.", cta: t.onGitHub } }),
    grainLineups: p({ href: "https://github.com/JoanDuarte/grain-lineups", logo: "github.png", name: "grain-lineups", card: { status: "oss", text: en ? "Which ships are loading grain at each port." : "Qué barcos están cargando granos en cada puerto.", cta: t.onGitHub } }),
    nautilus: p({ href: "https://github.com/nautechsystems/nautilus_trader/pulls?q=is%3Apr+author%3AJoanDuarte", logo: "gh-nautechsystems.png", name: "nautilus_trader", card: { status: "oss", meta: en ? "★ 32.7k · Rust trading engine" : "★ 32.7k · Motor de trading en Rust", text: en ? "Fix: a bracket order reopened a position after its exits closed." : "Fix: una orden bracket reabría una posición después de que sus salidas la cerraran.", cta: t.prs } }),
    strands: p({ href: "https://github.com/search?q=org%3Astrands-agents+is%3Apr+author%3AJoanDuarte&type=pullrequests", logo: "gh-strands-agents.png", name: "Strands Agents", card: { status: "oss", meta: en ? "★ 9.6k · AWS's SDK for AI agents" : "★ 9.6k · El SDK de AWS para agentes de IA", text: en ? "One fix merged, in its shell: sleep crashed on inf, NaN, huge or negative values. More in review." : "Un fix mergeado, en su shell: sleep se caía con inf, NaN y valores enormes o negativos. Hay más en revisión.", cta: t.prs } }),
    litellm: p({ href: "https://github.com/BerriAI/litellm/pull/61027", logo: "gh-berriai.png", name: "LiteLLM", card: { status: "oss", meta: "★ 65.7k · Y Combinator W23", text: en ? "Reported and co-authored a fix: tools built from an OpenAPI spec dropped any argument set to false or 0." : "Un fix que reporté y del que soy coautor: las herramientas armadas desde una spec de OpenAPI perdían los argumentos en false o 0.", cta: t.onGitHub } }),
    orcaFixes: p({ href: "https://github.com/stablyai/orca/pulls?q=is%3Apr+author%3AJoanDuarte", logo: "orca.png", name: "Orca", card: { status: "oss", meta: "★ 209.8k · Y Combinator W22", text: en ? "Two fixes merged: saving a GitHub description could delete its link definitions, and undoing a change on a symlink could overwrite the file it points to." : "Dos fixes mergeados: guardar una descripción de GitHub podía borrar las definiciones de sus links, y deshacer un cambio en un symlink podía pisar el archivo al que apunta.", cta: t.prs } }),
    orca: p({ href: "https://orca.dev", logo: "orca.png", name: "Orca", card: { meta: en ? "Desktop app" : "App de escritorio", text: en ? "Where I run my agents: each one has its job, its memory and its own workspace." : "Donde corro mis agentes: cada uno tiene su tarea, su memoria y su propio espacio de trabajo.", cta: t.site } }),
    jdstack: p({ href: "https://github.com/JoanDuarte/jdstack", logo: "github.png", name: "Jdstack", card: { title: "jdstack", status: "oss", meta: en ? "Fork of pstack, adapted by me" : "Fork de pstack, adaptado por mí", text: en ? "The skills and playbooks my agents follow: how to plan, fix a bug, review and ship." : "Las skills y playbooks que siguen mis agentes: cómo planear, arreglar un bug, revisar y publicar.", cta: t.onGitHub } }),
    jdbrain: p({ logo: "obsidian.png", name: "Jdbrain", card: { title: "jdbrain", status: "priv", text: en ? "My notes, books, courses and decisions, in one place my agents can read." : "Mis notas, libros, cursos y decisiones, en un lugar que mis agentes pueden leer." } }),
    chess: p({ href: `https://www.chess.com/${en ? "" : "es/"}member/joanduarte98`, logo: "chess.png", name: en ? "Chess" : "Ajedrez" }),
    reading: p({ href: "https://www.goodreads.com/joanduarte", logo: "goodreads.png", name: en ? "Reading" : "Lectura" }),
    github: p({ href: "https://github.com/JoanDuarte", logo: "github.png", name: "GitHub" }),
    x: p({ href: "https://x.com/jotyduarte", logo: "x.png", name: "X" }),
    linkedin: p({ href: "https://www.linkedin.com/in/joanduarte/", logo: "linkedin.png", name: "LinkedIn" }),
    email: p({ href: "mailto:joanduartepoliti@gmail.com", logo: "gmail.png", name: en ? "Email" : "Mail" }),
  };
}

// The landing text, in each language, around the contributions graph.
function Before({ lang }: { lang: Lang }) {
  const p = pills(lang);
  const post = (slug: string) => localePath(lang, `/writing/${slug}`);
  if (lang === "es")
    return (
      <>
        <p>
          Soy Joan, de <Place id="rosario" lang={lang}>Rosario, Argentina</Place>. A los 22{" "}
          <Link className="ul" href={post("three-graphics-cards")}>
            dejé la facultad para minar cripto
          </Link>{" "}
          con {p.inception}. Llegamos a 150 mineros de Bitcoin, y pagaron todo lo que vino después, {p.dl3arn} incluido.
        </p>
        <p>
          Hoy llevo adelante {p.stevay}, un estudio de software, con Franco Quattroqui. Nuestro producto principal es {p.catherby}, agentes que
          llevan la administración de un campo y preguntan antes de mover plata. También hicimos {p.flare}, {p.clikan}, {p.verelyn}, {p.prive},{" "}
          {p.aequsy}, {p.cortineria}, {p.obraya} y {p.duamak}.
        </p>
        <p>
          <Link className="ul" href={post("vaca-muerta-build")}>
            Lo que más me atrapa hoy es el trading de commodities físicos
          </Link>
          : los barcos, las cartas de crédito, la gente que mueve el petróleo y los granos del mundo. Hago herramientas abiertas para eso, como{" "}
          {p.lcChecker} y {p.grainLineups}. Arreglo bugs en proyectos open source como {p.orcaFixes}, {p.litellm}, {p.strands} y {p.nautilus}.
        </p>
      </>
    );
  return (
    <>
      <p>
        I&apos;m Joan, from <Place id="rosario" lang={lang}>Rosario, Argentina</Place>. At 22{" "}
        <Link className="ul" href={post("three-graphics-cards")}>
          I left university to mine crypto
        </Link>{" "}
        with {p.inception}. We got to 150 Bitcoin miners, and they paid for everything after, {p.dl3arn} included.
      </p>
      <p>
        Today I run {p.stevay}, a software studio, with Franco Quattroqui. Our main product is {p.catherby}, agents that run a farm&apos;s back office
        and ask before they move money. We&apos;ve also built {p.flare}, {p.clikan}, {p.verelyn}, {p.prive}, {p.aequsy}, {p.cortineria}, {p.obraya}{" "}
        and {p.duamak}.
      </p>
      <p>
        <Link className="ul" href={post("vaca-muerta-build")}>
          Physical commodity trading is what I&apos;m most into right now
        </Link>
        : the ships, the letters of credit, the people who move the world&apos;s oil and grain. I build open tools for it, like {p.lcChecker} and{" "}
        {p.grainLineups}. I fix bugs in open source projects like {p.orcaFixes}, {p.litellm}, {p.strands} and {p.nautilus}.
      </p>
    </>
  );
}

function After({ lang }: { lang: Lang }) {
  const p = pills(lang);
  if (lang === "es")
    return (
      <>
        <p>
          Trabajo con un equipo chico de agentes de IA en {p.orca}. Siguen {p.jdstack}, mi fork de pstack, un set abierto de skills y playbooks, y comparten{" "}
          {p.jdbrain}, mis notas, como memoria.
        </p>
        <p>
          Me gusta el {p.chess} y la {p.reading}, y hablo español e inglés.
        </p>
      </>
    );
  return (
    <>
      <p>
        I work with a small team of AI agents in {p.orca}. They follow {p.jdstack}, my fork of pstack, an open set of skills and playbooks, and share{" "}
        {p.jdbrain}, my notes, as their memory.
      </p>
      <p>
        I like playing {p.chess} and {p.reading}, and I speak Spanish and English.
      </p>
    </>
  );
}

function Contact({ lang }: { lang: Lang }) {
  const p = pills(lang);
  return lang === "es" ? (
    <p>
      Encontrame en {p.github}, {p.x}, {p.linkedin} o por {p.email}.
    </p>
  ) : (
    <p>
      Find me on {p.github}, {p.x}, {p.linkedin}, or {p.email}.
    </p>
  );
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang];
  const calendar = await getCalendar();
  const posts = getPosts(lang);
  const monthYear = new Intl.DateTimeFormat(t.locale, { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="site">
      <Controls lang={lang} path="/" />
      <div className="splash" aria-hidden="true">
        <div className="o" />
        <div className="n">Joan Duarte</div>
      </div>
      <Backdrop tint />
      <main className="wrap home">
        <VoiceOrb lang={lang} />

        <Before lang={lang} />

        <h2>
          {t.contributionsTitle}{" "}
          <span className="count">{`(${t.contributions(calendar.total.toLocaleString(t.locale))})`}</span>
        </h2>
        <div className="graph">
          <div className="grid" aria-hidden="true">
            {calendar.weeks.map((week, c) => {
              const style = { "--c": c } as React.CSSProperties;
              // GitHub's first week can start mid-week and its last week ends today:
              // pad so every column has seven rows, Sunday on top.
              const lead = c === 0 ? 7 - week.length : 0;
              const trail = c === 0 ? 0 : 7 - week.length;
              return (
                <span key={week[0]?.date ?? c}>
                  {Array.from({ length: lead }, (_, k) => <i key={`l${k}`} className="e" style={style} />)}
                  {week.map((d) => (
                    <i key={d.date} className={`l${d.level}`} data-t={dayLabel(d, lang)} style={style} />
                  ))}
                  {Array.from({ length: trail }, (_, k) => <i key={`t${k}`} className="e" style={style} />)}
                </span>
              );
            })}
          </div>
        </div>
        <div style={{ height: 40 }} />

        <After lang={lang} />

        <h2 style={{ marginTop: 34 }}>
          {t.writing} <span className="count">{`(${t.posts(posts.length)})`}</span>
        </h2>
        <div className="posts">
          {posts.map((post) => (
            <Link key={post.slug} className="post" href={localePath(lang, `/writing/${post.slug}`)}>
              <span>
                <span className="pt">{post.title}</span>
                <span className="ps">{post.subtitle}</span>
              </span>
              <span className="pd">{monthYear.format(new Date(`${post.date}T00:00:00Z`))}</span>
            </Link>
          ))}
        </div>

        <Contact lang={lang} />
      </main>
    </div>
  );
}
