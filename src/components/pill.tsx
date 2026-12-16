type Status = "live" | "closed" | "client" | "oss" | "priv";

const statusLabel: Record<Status, string> = {
  live: "Live",
  closed: "Closed",
  client: "Client",
  oss: "Open source",
  priv: "Private",
};

type Card = { title?: string; status?: Status; meta?: string; text: string; cta?: string };

export function Pill({
  href,
  logo,
  name,
  live,
  closed,
  card,
}: {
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
          <span className="th">
            <b>{card.title ?? name}</b>
            {card.status ? <span className={`st ${card.status}`}>{statusLabel[card.status]}</span> : null}
          </span>
          {card.meta ? <em>{card.meta}</em> : null}
          <span className="td">{card.text}</span>
          {card.cta ? <span className="cta">{card.cta}</span> : null}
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
