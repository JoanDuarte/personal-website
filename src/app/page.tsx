import Link from "next/link";
import { Pill } from "@/components/pill";
import { VoiceOrb } from "@/components/voice-orb";
import { dayLabel, getCalendar } from "@/lib/contributions";
import posts from "@/data/posts.json";

export const revalidate = 21600;

const site = "Click to open the site ↗";
const prs = "Click to see my PRs ↗";
const onGitHub = "Click to open on GitHub ↗";
const monthYear = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export default async function Page() {
  const calendar = await getCalendar();

  return (
    <div className="site backdrop">
      <div className="splash" aria-hidden="true">
        <div className="o" />
        <div className="n">Joan Duarte</div>
      </div>
      <div className="dots" />
      <div className="glow" />
      <main className="wrap home">
        <VoiceOrb />

        <p>
          I&apos;m Joan, from{" "}
          <a className="ul loc" href="https://www.google.com/maps/place/Rosario,+Santa+Fe,+Argentina" target="_blank" rel="noreferrer">
            Rosario, Argentina
            <span className="map" aria-hidden="true">
              <span className="m" />
              <span className="c">
                Rosario, Santa Fe<em>Open in Google Maps ↗</em>
                <small>© OpenStreetMap</small>
              </span>
            </span>
          </a>
          . At 22{" "}
          <Link className="ul" href="/writing/three-graphics-cards">
            I left university to mine crypto
          </Link>{" "}
          with{" "}
          <Pill logo="inception.png" name="Inception Crypto" card={{ meta: "2020–2026", text: "150 Bitcoin miners. They paid for everything after." }} />
          . We got to 150 Bitcoin miners, and they paid for everything after,{" "}
          <Pill href="https://dl3arn.vercel.app" logo="dl3arn.png" name="DL3ARN" closed card={{ status: "closed", meta: "2022–2024", text: "Turn credentials into digital ones anyone can verify.", cta: site }} />{" "}
          included.
        </p>

        <p>
          Today I run{" "}
          <Pill href="https://stevay.com" logo="stevay.svg" name="Stevay" card={{ meta: "Software studio · since 2025", text: "Custom software, automation and AI agents for Argentine companies. With Franco Quattroqui, since 2025.", cta: site }} />
          , a software studio, with Franco Quattroqui. Our main product is{" "}
          <Pill href="https://catherby.app" logo="catherby.png" name="Catherby" live card={{ status: "live", meta: "Main product", text: "Agents that run a farm's back office: sales, stock, partners, payroll. They ask before they move money.", cta: site }} />
          , agents that run a farm&apos;s back office and ask before they move money. We&apos;ve also built{" "}
          <Pill href="https://heyflare.app" logo="heyflare.png" name="Flare" live card={{ status: "live", meta: "iOS and Android · #3 on Product Hunt", text: "Say what's going on with you, and your closest friends hear it. #3 on Product Hunt.", cta: site }} />
          ,{" "}
          <Pill href="https://apps.apple.com/us/app/clikan-capture-your-real-life/id6754784652" logo="clikan.png" name="Clikan" live card={{ status: "live", meta: "iOS", text: "An app to save real moments.", cta: "Click to open the App Store ↗" }} />
          ,{" "}
          <Pill href="https://verelyn.com" logo="verelyn.png" name="Verelyn" closed card={{ status: "closed", meta: "2026", text: "News briefings with sources, for your AI assistant or your inbox.", cta: site }} />
          ,{" "}
          <Pill href="https://heyprive.com" logo="heyprive.png" name="Privé" closed card={{ status: "closed", meta: "2026", text: "Sell and get paid through Telegram, with Mercado Pago.", cta: site }} />
          ,{" "}
          <Pill href="https://aequsy.vercel.app" logo="aequsy.png" name="Aequsy" closed card={{ status: "closed", meta: "2025", text: "Prize draws for life goals, verified on-chain.", cta: site }} />
          ,{" "}
          <Pill href="https://lacortineriadeco.com" logo="lacortineriadeco.png" name="La Cortinería" card={{ status: "client", text: "Quote blinds and awnings online at showroom prices.", cta: site }} />
          ,{" "}
          <Pill href="https://obraya-swart.vercel.app" logo="obraya.svg" name="ObraYa" card={{ status: "client", text: "Contractors describe the job on WhatsApp and get a quote back.", cta: site }} />{" "}
          and{" "}
          <Pill href="https://duamak.com.ar" logo="duamak-mark.png" name="Duamak" card={{ status: "client", text: "A construction company. Website, ERP integration and ads.", cta: site }} />
          .
        </p>

        <p>
          <Link className="ul" href="/writing/vaca-muerta-build">
            Physical commodity trading is what I&apos;m most into right now
          </Link>
          : the ships, the letters of credit, the people who move the world&apos;s oil and grain. I build open tools for it, like{" "}
          <Pill href="https://github.com/JoanDuarte/lc-checker" logo="github.png" name="lc-checker" card={{ status: "oss", text: "Checks a letter of credit against its shipping documents.", cta: onGitHub }} />{" "}
          and{" "}
          <Pill href="https://github.com/JoanDuarte/grain-lineups" logo="github.png" name="grain-lineups" card={{ status: "oss", text: "Which ships are loading grain at each port.", cta: onGitHub }} />
          , and I fix bugs in open source projects like{" "}
          <Pill href="https://github.com/nautechsystems/nautilus_trader/pulls?q=is%3Apr+author%3AJoanDuarte" logo="gh-nautechsystems.png" name="nautilus_trader" card={{ status: "oss", meta: "★ 32.4k · Rust trading engine", text: "Fix: a bracket order reopened a position after its exits closed.", cta: prs }} />
          ,{" "}
          <Pill href="https://github.com/electricitymaps/electricitymaps-contrib/pulls?q=is%3Apr+author%3AJoanDuarte" logo="gh-electricitymaps.png" name="Electricity Maps" card={{ status: "oss", meta: "★ 4.1k · Live carbon data for grids", text: "Fixes: Bolivia's new grid API, New England battery storage.", cta: prs }} />{" "}
          and AWS&apos;s{" "}
          <Pill href="https://github.com/strands-agents/harness-sdk/pulls?q=is%3Apr+author%3AJoanDuarte" logo="gh-strands-agents.png" name="Strands Agents" card={{ status: "oss", meta: "★ 9.5k · AWS's SDK for AI agents", text: "Fixes: citations for models that can't read them, three bash bugs in its shell.", cta: prs }} />
          .
        </p>

        <h2>
          Contributions <span className="count">({calendar.total.toLocaleString("en-US")} in the last year)</span>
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
                    <i key={d.date} className={`l${d.level}`} data-t={dayLabel(d)} style={style} />
                  ))}
                  {Array.from({ length: trail }, (_, k) => <i key={`t${k}`} className="e" style={style} />)}
                </span>
              );
            })}
          </div>
        </div>
        <div style={{ height: 40 }} />

        <p>
          I work with a small team of AI agents in{" "}
          <Pill href="https://orca.dev" logo="orca.png" name="Orca" card={{ meta: "Desktop app", text: "Where I run my agents: each one has its job, its memory and its own workspace.", cta: site }} />
          . They follow{" "}
          <Pill href="https://github.com/JoanDuarte/jdstack" logo="github.png" name="Jdstack" card={{ title: "jdstack", status: "oss", text: "The skills and playbooks my agents follow: how to plan, fix a bug, review and ship.", cta: onGitHub }} />
          , my open set of skills and playbooks, and share{" "}
          <Pill logo="obsidian.png" name="Jdbrain" card={{ title: "jdbrain", status: "priv", text: "My notes, books, courses and decisions, in one place my agents can read." }} />
          , my notes, as their memory.
        </p>

        <p>
          I like playing <Pill href="https://www.chess.com/member/joanduarte98" logo="chess.png" name="Chess" /> and{" "}
          <Pill href="https://www.goodreads.com/joanduarte" logo="goodreads.png" name="Reading" />, and I speak Spanish and English.
        </p>

        <h2 style={{ marginTop: 34 }}>
          Writing <span className="count">({posts.length} posts)</span>
        </h2>
        <div className="posts">
          {posts.map((post) => (
            <Link key={post.slug} className="post" href={`/writing/${post.slug}`}>
              <span>
                <span className="pt">{post.title}</span>
                <span className="ps">{post.subtitle}</span>
              </span>
              <span className="pd">{monthYear.format(new Date(`${post.date}T00:00:00Z`))}</span>
            </Link>
          ))}
        </div>

        <p>
          Find me on <Pill href="https://github.com/JoanDuarte" logo="github.png" name="GitHub" />,{" "}
          <Pill href="https://x.com/jotyduarte" logo="x.png" name="X" />,{" "}
          <Pill href="https://www.linkedin.com/in/joanduarte/" logo="linkedin.png" name="LinkedIn" />, or{" "}
          <Pill href="mailto:joanduartepoliti@gmail.com" logo="gmail.png" name="Email" />.
        </p>
      </main>
    </div>
  );
}
