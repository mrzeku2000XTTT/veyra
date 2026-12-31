const SILHOUETTE = [
  [196, 528], [452, 528], [452, 476], [392, 470], [372, 402], [402, 300],
  [396, 214], [366, 150], [336, 186], [300, 132], [258, 178], [214, 226],
  [168, 252], [196, 286], [232, 280], [262, 330], [228, 400], [196, 470],
];

const DEPTH = [-84, 50];

const SIDE_TONES = ["#0B4B45", "#0E5A52", "#0A3F3A", "#116057"];

const NODES = [
  [214, 226], [258, 178], [300, 132], [336, 186], [366, 150], [396, 214],
  [402, 300], [372, 402], [392, 470], [452, 476], [452, 528], [196, 528],
  [196, 470], [228, 400], [262, 330], [232, 280], [196, 286], [168, 252],
  [300, 330], [342, 384], [288, 462],
];

const LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9],
  [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16],
  [16, 17], [17, 0], [1, 18], [18, 19], [19, 20], [20, 12], [18, 15],
  [19, 8], [13, 20], [3, 18], [7, 19], [6, 18], [14, 19],
];

const FLOAT_NODES = [[534, 118], [586, 232], [498, 56]];

const FLOAT_LINKS = [[534, 118, 366, 150], [586, 232, 452, 476], [498, 56, 396, 214]];

const PULSING = [2, 5, 13, 19, 534];

const pts = (arr) => arr.map((p) => p.join(",")).join(" ");

export default function IsoKnight({ className = "" }) {
  const back = SILHOUETTE.map(([x, y]) => [x + DEPTH[0], y + DEPTH[1]]);

  const sideFaces = SILHOUETTE.map((p, i) => {
    const q = SILHOUETTE[(i + 1) % SILHOUETTE.length];
    const p2 = [p[0] + DEPTH[0], p[1] + DEPTH[1]];
    const q2 = [q[0] + DEPTH[0], q[1] + DEPTH[1]];
    return { key: i, points: [p, q, q2, p2], fill: SIDE_TONES[i % SIDE_TONES.length] };
  });

  return (
    <svg
      viewBox="34 44 576 508"
      className={className}
      role="img"
      aria-label="Isometric geometric chess knight built from faceted planes and a network of nodes"
    >
      <defs>
        <clipPath id="knight-face">
          <polygon points={pts(SILHOUETTE)} />
        </clipPath>
        <linearGradient id="knight-ink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#171714" />
          <stop offset="100%" stopColor="#0B0B09" />
        </linearGradient>
      </defs>

      {/* extruded body: back plane */}
      <polygon points={pts(back)} fill="#082B27" />

      {/* side planes */}
      {sideFaces.map((f) => (
        <polygon key={f.key} points={pts(f.points)} fill={f.fill} />
      ))}

      {/* front face */}
      <polygon points={pts(SILHOUETTE)} fill="url(#knight-ink)" />

      {/* facet hairlines on the face */}
      <g clipPath="url(#knight-face)" stroke="#17766B" strokeWidth="0.75" opacity="0.55">
        <line x1="168" y1="252" x2="452" y2="118" />
        <line x1="196" y1="470" x2="452" y2="336" />
        <line x1="262" y1="330" x2="452" y2="430" />
        <line x1="196" y1="528" x2="402" y2="300" />
        <line x1="228" y1="400" x2="452" y2="528" />
      </g>

      {/* network */}
      <g>
        {LINKS.map(([a, b], i) => {
          const [x1, y1] = NODES[a];
          const [x2, y2] = NODES[b];
          return (
            <line
              key={`l-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#17766B"
              strokeWidth="0.9"
              opacity="0.5"
            />
          );
        })}
        {FLOAT_LINKS.map(([x1, y1, x2, y2], i) => (
          <line
            key={`f-${i}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#0B4B45"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            opacity="0.4"
          />
        ))}
        {NODES.map(([cx, cy], i) => (
          <g key={`n-${i}`} className={PULSING.includes(i) ? "animate-pulse" : undefined} style={{ animationDelay: `${(i % 5) * 0.6}s` }}>
            <circle cx={cx} cy={cy} r="5.5" fill="#F7F3EC" />
            <circle cx={cx} cy={cy} r="2.2" fill="#0B4B45" />
          </g>
        ))}
        {FLOAT_NODES.map(([cx, cy], i) => (
          <g key={`fn-${i}`} className="animate-pulse" style={{ animationDelay: `${i * 1.1}s` }}>
            <circle cx={cx} cy={cy} r="4" fill="none" stroke="#0B4B45" strokeWidth="1" opacity="0.7" />
            <circle cx={cx} cy={cy} r="1.6" fill="#0B4B45" />
          </g>
        ))}
      </g>
    </svg>
  );
}