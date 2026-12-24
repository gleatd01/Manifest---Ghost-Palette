import { DiagramSpec } from '../types/math';

interface Props {
  diagram: DiagramSpec;
}

export function MathDiagramSvg({ diagram }: Props) {
  if (diagram.kind === 'count_stars') {
    const cols = Math.min(6, diagram.count);
    const rows = Math.ceil(diagram.count / cols);
    const cell = 38;
    const w = cols * cell + 24;
    const h = rows * cell + 20;
    const items = Array.from({ length: diagram.count }, (_, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      return { x: 12 + c * cell + cell / 2, y: 10 + r * cell + cell / 2 };
    });
    return (
      <div className="my-3 flex justify-center">
        <svg viewBox={`0 0 ${w} ${h}`} className="max-h-36 w-auto rounded-xl bg-slate-900/90 border border-sky-400/30 p-2">
          {items.map((pt, i) => (
            <text
              key={i}
              x={pt.x}
              y={pt.y + 8}
              textAnchor="middle"
              fontSize="24"
              fill={diagram.color}
            >
              {diagram.emoji}
            </text>
          ))}
        </svg>
      </div>
    );
  }

  if (diagram.kind === 'shape') {
    return (
      <div className="my-3 flex justify-center">
        <svg viewBox="0 0 180 120" className="h-32 w-48 rounded-xl bg-slate-900/90 border border-sky-400/30">
          {diagram.shape === 'circle' && (
            <circle cx="90" cy="60" r="42" fill="#38bdf8" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="4" />
          )}
          {diagram.shape === 'triangle' && (
            <polygon points="90,16 34,102 146,102" fill="#34d399" fillOpacity="0.28" stroke="#34d399" strokeWidth="4" />
          )}
          {diagram.shape === 'square' && (
            <rect x="50" y="20" width="80" height="80" fill="#f59e0b" fillOpacity="0.28" stroke="#f59e0b" strokeWidth="4" />
          )}
          {diagram.shape === 'rectangle' && (
            <rect x="26" y="30" width="128" height="60" fill="#a855f7" fillOpacity="0.28" stroke="#a855f7" strokeWidth="4" />
          )}
          {diagram.shape === 'pentagon' && (
            <polygon points="90,14 140,50 121,104 59,104 40,50" fill="#fb7185" fillOpacity="0.28" stroke="#fb7185" strokeWidth="4" />
          )}
          {diagram.shape === 'hexagon' && (
            <polygon points="62,18 118,18 146,60 118,102 62,102 34,60" fill="#22d3ee" fillOpacity="0.28" stroke="#22d3ee" strokeWidth="4" />
          )}
        </svg>
      </div>
    );
  }

  if (diagram.kind === 'fraction_bar') {
    const w = 280;
    const h = 64;
    const pad = 16;
    const barW = w - pad * 2;
    const segW = barW / diagram.denominator;
    return (
      <div className="my-3 flex justify-center">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-20 w-72 rounded-xl bg-slate-900/90 border border-sky-400/30">
          {Array.from({ length: diagram.denominator }, (_, i) => (
            <rect
              key={i}
              x={pad + i * segW}
              y={14}
              width={segW}
              height={36}
              fill={i < diagram.numerator ? '#38bdf8' : '#1e293b'}
              stroke="#e2e8f0"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (diagram.kind === 'angle') {
    const cx = 110;
    const cy = 96;
    const r = 72;
    const rad = (diagram.degrees * Math.PI) / 180;
    const x2 = cx + r * Math.cos(rad);
    const y2 = cy - r * Math.sin(rad);
    const arcR = 26;
    const ax = cx + arcR * Math.cos(rad);
    const ay = cy - arcR * Math.sin(rad);
    return (
      <div className="my-3 flex justify-center">
        <svg viewBox="0 0 220 120" className="h-32 w-56 rounded-xl bg-slate-900/90 border border-sky-400/30">
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
          {diagram.degrees === 90 ? (
            <path d={`M ${cx + 16} ${cy} L ${cx + 16} ${cy - 16} L ${cx} ${cy - 16}`} fill="none" stroke="#f8fafc" strokeWidth="2" />
          ) : (
            <path
              d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay}`}
              fill="none"
              stroke="#34d399"
              strokeWidth="2.5"
            />
          )}
          <circle cx={cx} cy={cy} r="4" fill="#f8fafc" />
          <text x={cx + 32} y={cy - 12} fill="#e2e8f0" fontSize="13" fontWeight="bold">
            {diagram.degrees}°
          </text>
        </svg>
      </div>
    );
  }

  // right_triangle
  const { a, b, c, unknown } = diagram;
  return (
    <div className="my-3 flex justify-center">
      <svg viewBox="0 0 240 135" className="h-36 w-64 rounded-xl bg-slate-900/90 border border-sky-400/30">
        <polygon points="48,108 192,108 192,26" fill="#38bdf8" fillOpacity="0.16" stroke="#38bdf8" strokeWidth="3" />
        <path d="M 178 108 L 178 94 L 192 94" fill="none" stroke="#f8fafc" strokeWidth="2" />
        <text x="36" y="116" fill="#fbbf24" fontSize="13" fontWeight="bold">A</text>
        <text x="198" y="116" fill="#cbd5e1" fontSize="12">C</text>
        <text x="196" y="24" fill="#cbd5e1" fontSize="12">B</text>
        <text x="200" y="72" fill="#e2e8f0" fontSize="13" fontWeight="bold">a = {a}</text>
        <text x="108" y="124" fill="#e2e8f0" fontSize="13" fontWeight="bold">
          {unknown === 'b' ? 'b = ?' : `b = ${b}`}
        </text>
        <text x="98" y="58" fill="#fbbf24" fontSize="13" fontWeight="bold">
          {unknown === 'c' ? 'c = ?' : `c = ${c}`}
        </text>
      </svg>
    </div>
  );
}
