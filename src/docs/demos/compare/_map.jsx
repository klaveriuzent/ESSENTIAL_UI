// A drawn map of one area, in 2024 (land cleared) and 2026 (planted, with roads): same size,
// same river and boundary, so the two layers line up exactly under Compare.
const BLOCKS = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'];

export function EstateMap({ year = 2024 }) {
  const planted = year >= 2026;
  return (
    <svg viewBox="0 0 800 450" role="img" aria-label={planted ? 'Peta blok 2026: sudah tertanam, jalan blok selesai' : 'Peta blok 2024: lahan baru dibuka'} className="block h-auto w-full">
      <rect width="800" height="450" fill={planted ? '#d9ead0' : '#e8dcc4'} />
      {/* ground texture */}
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={(i * 137) % 800} cy={(i * 89) % 450} r={6 + (i % 5) * 3} fill={planted ? '#c6dfb8' : '#d8c6a3'} opacity="0.7" />
      ))}
      {/* river, the same in both years */}
      <path d="M-10 330 C 120 300, 200 380, 330 350 S 560 280, 640 330 S 760 400, 810 380" fill="none" stroke="#7fb2d9" strokeWidth="22" strokeLinecap="round" />
      {/* block boundary */}
      <rect x="70" y="40" width="660" height="250" fill="none" stroke="#8a6d3b" strokeWidth="2" strokeDasharray="8 6" />
      {planted ? (
        <>
          {BLOCKS.map((name, i) => {
            const x = 80 + (i % 4) * 162;
            const y = 50 + Math.floor(i / 4) * 80;
            return (
              <g key={name}>
                <rect x={x} y={y} width="150" height="68" rx="4" fill={i % 3 === 2 ? '#7fb069' : '#5e9c4a'} />
                {Array.from({ length: 24 }, (_, k) => (
                  <circle key={k} cx={x + 14 + (k % 8) * 17} cy={y + 14 + Math.floor(k / 8) * 20} r="5" fill="#3f7a32" />
                ))}
                <text x={x + 75} y={y + 40} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" stroke="#2f5d25" strokeWidth="3" paintOrder="stroke">
                  {name}
                </text>
              </g>
            );
          })}
          {/* block roads */}
          <path d="M70 300 H730 M400 40 V300" stroke="#b08850" strokeWidth="8" />
        </>
      ) : (
        <>
          {/* cleared land and a few old stands */}
          <path d="M90 60 L380 70 L360 270 L100 260 Z" fill="#cdb48a" />
          <path d="M430 60 L720 50 L710 270 L440 280 Z" fill="#d2bb92" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={460 + (i % 7) * 36} cy={110 + Math.floor(i / 7) * 90} r="12" fill="#8fae6b" />
          ))}
          <path d="M70 300 H400" stroke="#b08850" strokeWidth="6" strokeDasharray="14 8" />
        </>
      )}
      <text x="80" y="425" fontSize="14" fill="#5c4a2a">
        Area contoh · {year}
      </text>
    </svg>
  );
}
