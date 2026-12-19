// Connect-the-dots drawings on the landing's dot grid: a few small line icons
// whose corners sit on the grid's dots, and a spark that runs along each one
// in turn. Points are in grid steps (22px): x from the page's center line, y
// from the top. Drawings with a `phone` place also show under 680px.
const STEP = 22;

type Point = [x: number, y: number];
type Drawing = { name: string; at: Point; phone?: Point; lines: Point[][] };

const drawings: Drawing[] = [
  {
    name: "laptop",
    at: [-25, 5],
    phone: [1, 22],
    lines: [
      [[0, 4], [0, 0], [6, 0], [6, 4], [0, 4], [-1, 5], [7, 5], [6, 4]],
    ],
  },
  {
    name: "chip",
    at: [18, 12],
    lines: [
      [[1, 1], [5, 1], [5, 5], [1, 5], [1, 1]],
      [[2, 2], [4, 2], [4, 4], [2, 4], [2, 2]],
      [[2, 0], [2, 1]], [[4, 0], [4, 1]], [[2, 5], [2, 6]], [[4, 5], [4, 6]],
      [[0, 2], [1, 2]], [[0, 4], [1, 4]], [[5, 2], [6, 2]], [[5, 4], [6, 4]],
    ],
  },
  {
    name: "gpu",
    at: [-27, 27],
    lines: [
      [[0, 0], [9, 0], [9, 4], [0, 4], [0, 0]],
      [[2, 1], [3, 2], [2, 3], [1, 2], [2, 1]],
      [[6, 1], [7, 2], [6, 3], [5, 2], [6, 1]],
      [[2, 4], [2, 5], [6, 5], [6, 4]],
    ],
  },
  {
    name: "terminal",
    at: [17, 36],
    phone: [2, 50],
    lines: [
      [[0, 0], [6, 0], [6, 4], [0, 4], [0, 0]],
      [[1, 1], [2, 2], [1, 3]],
      [[3, 3], [4, 3]],
      [[3, 4], [3, 5]], [[2, 5], [4, 5]],
    ],
  },
  {
    name: "phone",
    at: [-22, 48],
    lines: [
      [[0, 0], [3, 0], [3, 5], [0, 5], [0, 0]],
      [[1, 4], [2, 4]],
    ],
  },
];

const px = ([x, y]: Point) => `${x * STEP} ${y * STEP}`;

export function Sketch() {
  return (
    <div className="sketch" aria-hidden="true">
      {drawings.map(({ name, at, phone, lines }, n) => {
        const d = lines.map((l) => "M" + l.map(px).join("L")).join("");
        const dots = [...new Set(lines.flat().map(px))];
        const style = {
          "--sx": `${at[0] * STEP}px`, "--sy": `${at[1] * STEP}px`,
          "--spx": phone ? `${phone[0] * STEP}px` : undefined, "--spy": phone ? `${phone[1] * STEP}px` : undefined,
          "--n": n,
        } as React.CSSProperties;
        return (
          <svg key={name} className={phone ? "phone" : undefined} style={style}>
            <path d={d} />
            {dots.map((p) => {
              const [cx, cy] = p.split(" ");
              return <circle key={p} cx={cx} cy={cy} r="1.6" />;
            })}
            <path className="spark" d={d} pathLength={100} />
          </svg>
        );
      })}
    </div>
  );
}
