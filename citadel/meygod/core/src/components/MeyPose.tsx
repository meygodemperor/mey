import type { CSSProperties } from "react";

export interface MeyPoseProps {
  /** Pose photo source. Defaults to the app-served `/pose.png`. */
  src?: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyPose — the canonical MeyVanguard hero pose photograph.
 *
 * One photo, one component: every printable (business card, poster, …) renders
 * the pose through here instead of hand-rolling an `<img>`. There is no
 * brand — it is the single canon pose. `src` defaults to the app-served
 * `/pose.png`; sizing stays with the caller.
 */
export default function MeyPose({
  src = "/pose.png",
  alt = "MeyVanguard pose",
  className,
  style,
}: MeyPoseProps) {
  return <img src={src} alt={alt} className={className} style={style} />;
}
