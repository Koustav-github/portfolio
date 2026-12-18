import type { CSSProperties } from "react";

/**
 * A menu label rendered as a two-faced "dice": a dim front face and a
 * bright light face. Hovering the enclosing link/button (or the label
 * itself) rotates it on the X-axis to reveal the light face.
 * The light face is a CSS pseudo-element, so the label is in the page only
 * once. Pure CSS 3D — see `.flip*` rules in globals.css.
 */
export default function FlipText({
  label,
  light,
  className = "",
}: {
  label: string;
  /** color of the revealed light face (defaults to --fg) */
  light?: string;
  className?: string;
}) {
  const style = light ? ({ ["--flip-light"]: light } as CSSProperties) : undefined;
  return (
    <span className={`flip ${className}`} style={style}>
      <span className="flip__inner" data-label={label}>
        <span className="flip__face">{label}</span>
      </span>
    </span>
  );
}
