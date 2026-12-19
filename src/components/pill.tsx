import { type Lang, ui } from "@/lib/i18n";

type Status = keyof (typeof ui)["en"]["status"];

type Card = { title?: string; status?: Status; meta?: string; text: string; cta?: string };

export function Pill({
  lang,
  href,
  logo,
  name,
  live,
  closed,
  card,
}: {
  lang: Lang;
  href?: string;
  logo: string;
  name: string;
  live?: boolean;
  closed?: boolean;
  card?: Card;
}) {
  const className = `pill${closed ? " closed" : ""}${live ? " live" : ""}`;
  const inner = (
    <>
      <img src={`/logos/${logo}`} alt="" width={18} height={18} />
      {name}
      {live ? <i className="dot" /> : null}
      {card ? (
        <span className="tip">
          <span className="art" data-logo={`/logos/${logo}`} />
          <span className="th">
            <b>{card.title ?? name}</b>
            {card.status ? <span className={`st ${card.status}`}>{ui[lang].status[card.status]}</span> : null}
          </span>
          {card.meta ? <em>{card.meta}</em> : null}
          <span className="td">{card.text}</span>
          {card.cta ? (
            <span className="cta">
              <span className="mouse">{card.cta}</span>
              <span className="touch">{ui[lang].tapAgain}</span>
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );
  if (!href) {
    return (
      <span className={className} tabIndex={card ? 0 : undefined}>
        {inner}
      </span>
    );
  }
  const external = href.startsWith("http");
  return (
    <a className={className} href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
      {inner}
    </a>
  );
}
