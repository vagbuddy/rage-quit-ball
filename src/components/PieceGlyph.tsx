import { maskToRgb } from "../game/logic";

// A single coloured circle, styled the same way board circles are (glossy
// highlight + glow) so legends and previews match the play field.
export function PieceGlyph({ mask, size }: { mask: number; size: number }) {
  const color = maskToRgb(mask);
  return (
    <span
      className="glyph"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.5), rgba(255,255,255,0) 45%), ${color}`,
        boxShadow: `0 0 ${Math.round(size * 0.4)}px ${color}, inset 0 0 ${Math.round(
          size * 0.25
        )}px rgba(255,255,255,0.25)`,
      }}
    />
  );
}
