import type { Direction, Persona } from './personas';

export type RivalMood = 'idle' | 'chant' | 'point' | 'taunt' | 'sad' | 'caught';

const LOOK_OFFSET: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -3.5 },
  down: { dx: 0, dy: 3.5 },
  left: { dx: -4, dy: 0 },
  right: { dx: 4, dy: 0 },
};

const HAND_POS: Record<Direction, { x: number; y: number }> = {
  up: { x: 110, y: 24 },
  down: { x: 110, y: 184 },
  left: { x: 30, y: 104 },
  right: { x: 190, y: 104 },
};

const FINGER_END: Record<Direction, { x: number; y: number }> = {
  up: { x: 110, y: 8 },
  down: { x: 110, y: 200 },
  left: { x: 14, y: 104 },
  right: { x: 206, y: 104 },
};

type RivalFaceProps = {
  persona: Persona;
  mood: RivalMood;
  pointDir: Direction | null;
  lookDir: Direction | null;
};

/**
 * The rival, drawn as one parameterized cartoon face: each persona swaps
 * colors and one signature accessory (cap, sweatband, sunglasses, mustache).
 */
export const RivalFace = ({ persona, mood, pointDir, lookDir }: RivalFaceProps) => {
  const p = persona;
  const eyeDir = pointDir ?? lookDir;
  const off = eyeDir ? LOOK_OFFSET[eyeDir] : { dx: 0, dy: 0 };
  const eyeR = mood === 'caught' ? 7 : 5.5;
  const lean = pointDir ? LOOK_OFFSET[pointDir] : { dx: 0, dy: 0 };

  return (
    <svg
      viewBox="0 0 220 220"
      className="w-full h-full"
      role="img"
      aria-label={p.name}
    >
      {/* shirt */}
      <path
        d="M52 220 L60 178 Q110 160 160 178 L168 220 Z"
        fill={p.shirt}
      />
      <path d="M96 172 L110 186 L124 172 L118 168 L110 176 L102 168 Z" fill={p.accent} />
      {/* neck + ears + head */}
      <rect x="99" y="146" width="22" height="22" rx="6" fill={p.skinTone} />
      <circle cx="55" cy="104" r="9" fill={p.skinTone} />
      <circle cx="165" cy="104" r="9" fill={p.skinTone} />
      <g transform={`translate(${lean.dx * 0.7} ${lean.dy * 0.7})`}>
        <circle cx="110" cy="102" r="54" fill={p.skinTone} />

        {/* hair / headwear per persona */}
        {p.accessory === 'cap' && (
          <g>
            <path d="M54 102 A56 56 0 0 1 166 102 Z" fill={p.hair} />
            <rect x="46" y="98" width="128" height="10" rx="5" fill={p.hair} />
            <circle cx="110" cy="47" r="5" fill={p.accent} />
          </g>
        )}
        {p.accessory === 'sweatband' && (
          <g>
            <path d="M56 96 A54 54 0 0 1 164 96 L164 78 A54 40 0 0 0 56 78 Z" fill={p.hair} />
            <ellipse cx="110" cy="44" rx="10" ry="7" fill={p.hair} />
            <rect x="57" y="80" width="106" height="15" rx="7" fill={p.accent} />
          </g>
        )}
        {p.accessory === 'sunglasses' && (
          <g>
            <path d="M54 100 A56 56 0 0 1 166 100 L166 92 A56 48 0 0 0 54 92 Z" fill={p.hair} />
            <rect x="52" y="94" width="12" height="52" rx="6" fill={p.hair} />
            <rect x="156" y="94" width="12" height="52" rx="6" fill={p.hair} />
          </g>
        )}
        {p.accessory === 'mustache' && (
          <path d="M60 92 A50 50 0 0 1 160 92 L160 82 A50 42 0 0 0 60 82 Z" fill={p.hair} />
        )}

        {/* brows */}
        {p.accessory !== 'sunglasses' &&
          (p.bushyBrows ? (
            <g fill={p.hair}>
              <rect x="72" y="86" width="28" height="9" rx="4.5" transform="rotate(-6 86 90)" />
              <rect x="120" y="86" width="28" height="9" rx="4.5" transform="rotate(6 134 90)" />
            </g>
          ) : (
            <g stroke="#3a2c20" strokeWidth="3.5" strokeLinecap="round">
              <line x1="76" y1={mood === 'taunt' ? 92 : 89} x2="100" y2={mood === 'taunt' ? 87 : 89} />
              <line x1="120" y1={mood === 'taunt' ? 87 : 89} x2="144" y2={mood === 'taunt' ? 92 : 89} />
            </g>
          ))}

        {/* eyes (or sunglasses) */}
        {p.accessory === 'sunglasses' ? (
          <g>
            <rect x="70" y="94" width="34" height="22" rx="7" fill="#14161c" stroke={p.accent} strokeWidth="2" />
            <rect x="116" y="94" width="34" height="22" rx="7" fill="#14161c" stroke={p.accent} strokeWidth="2" />
            <line x1="104" y1="100" x2="116" y2="100" stroke={p.accent} strokeWidth="2.5" />
          </g>
        ) : (
          <g fill="#20222a">
            <circle cx={88 + off.dx} cy={106 + off.dy} r={eyeR} />
            <circle cx={132 + off.dx} cy={106 + off.dy} r={eyeR} />
            <circle cx={88 + off.dx + 1.8} cy={106 + off.dy - 1.8} r="1.7" fill="#ffffff" />
            <circle cx={132 + off.dx + 1.8} cy={106 + off.dy - 1.8} r="1.7" fill="#ffffff" />
          </g>
        )}

        {/* freckles */}
        {p.freckles && (
          <g fill="#c47b4a" opacity="0.85">
            <circle cx="72" cy="120" r="1.9" />
            <circle cx="81" cy="124" r="1.9" />
            <circle cx="139" cy="124" r="1.9" />
            <circle cx="148" cy="120" r="1.9" />
          </g>
        )}

        {/* nose */}
        <path d="M110 112 q5 8 -1 13" stroke="#d99a5b" strokeWidth="3" fill="none" strokeLinecap="round" />

        {/* mustache sits over the mouth area */}
        {p.accessory === 'mustache' && (
          <path
            d="M82 134 Q110 121 138 134 Q127 149 110 142 Q93 149 82 134 Z"
            fill={p.hair}
          />
        )}

        {/* mouth by mood (hidden under the mustache) */}
        {p.accessory !== 'mustache' &&
          (mood === 'chant' ? (
            <ellipse cx="110" cy="136" rx="7" ry="9" fill="#7a3324" />
          ) : mood === 'caught' ? (
            <ellipse cx="110" cy="137" rx="5.5" ry="7" fill="#7a3324" />
          ) : mood === 'taunt' ? (
            <path d="M93 131 Q110 145 127 131 L123 139 Q110 146 97 139 Z" fill="#7a3324" />
          ) : mood === 'sad' ? (
            <line x1="99" y1="137" x2="121" y2="137" stroke="#7a4a3a" strokeWidth="3.5" strokeLinecap="round" />
          ) : (
            <path d="M97 132 Q110 141 123 132" stroke="#7a4a3a" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          ))}
      </g>

      {/* pointing hand */}
      {pointDir && (
        <g className="sb-snap">
          <line
            x1={HAND_POS[pointDir].x}
            y1={HAND_POS[pointDir].y}
            x2={FINGER_END[pointDir].x}
            y2={FINGER_END[pointDir].y}
            stroke="#3a2c20"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <line
            x1={HAND_POS[pointDir].x}
            y1={HAND_POS[pointDir].y}
            x2={FINGER_END[pointDir].x}
            y2={FINGER_END[pointDir].y}
            stroke={p.skinTone}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle
            cx={HAND_POS[pointDir].x}
            cy={HAND_POS[pointDir].y}
            r="11"
            fill={p.skinTone}
            stroke="#3a2c20"
            strokeWidth="2.5"
          />
        </g>
      )}
    </svg>
  );
};

type MiniFaceProps = {
  lookDir: Direction | null;
  tone: string;
};

/** The player's own little face — eyes snap toward the chosen look. */
export const MiniFace = ({ lookDir, tone }: MiniFaceProps) => {
  const off = lookDir ? LOOK_OFFSET[lookDir] : { dx: 0, dy: 0 };
  return (
    <svg viewBox="0 0 48 48" className="w-full h-full" role="img" aria-label="You">
      <circle cx="24" cy="24" r="21" fill={tone} stroke="#3a2c20" strokeWidth="2" />
      <path d="M6 20 A21 21 0 0 1 42 20 Z" fill="#374151" />
      <circle cx={17 + off.dx} cy={25 + off.dy} r="2.8" fill="#20222a" />
      <circle cx={31 + off.dx} cy={25 + off.dy} r="2.8" fill="#20222a" />
      <path d="M19 33 Q24 36.5 29 33" stroke="#7a4a3a" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
};
