"use client";

import { MeyQR, MeyTagBox, cn, type MeyMasterTitleProps } from "@meygod/core";
import { MEYVANGUARD_TAGLINE } from "../brand";
import MeyVanguardEye from "./MeyVanguardEye";
import MeyWordmark from "./MeyWordmark";
import "../../styles/master-title.css";

/**
 * MeyVanguardMasterTitle — MeyVanguard's MeyMasterTitle re-build.
 *
 * The rally-poster masthead shared by every printable and the web: hammer-eye
 * sigil, MeyWordmark + tilted MEYVANGD chip, creed caption, overlay QR. It owns
 * its styles (side-effect import), so it renders anywhere with no consumer CSS
 * import. Content is prop-driven with vanguard defaults.
 */
export default function MeyVanguardMasterTitle({
  qr = true,
  size = "a4",
  motion = "off",
  wordmark,
  tag = "MEYVANGD",
  creed = MEYVANGUARD_TAGLINE,
  className,
  style,
}: MeyMasterTitleProps) {
  return (
    <div
      className={cn("deed-masthead", size === "card" && "deed-masthead--card", className)}
      style={style}
    >
      {qr && (
        <span className="deed-qr" role="img" aria-label="QR code for meyvanguard.com">
          <MeyQR
            url="https://meyvanguard.com"
            brand="vanguard"
            fg="#ffffff"
            plaque="none"
            accent="#ff0066"
            pupil="#0a0208"
            sigilModules={15}
            size={128}
          />
          <span className="deed-qr-caption">meyvanguard.com</span>
        </span>
      )}
      <span className="deed-sigil">
        <MeyVanguardEye fluid motion={motion} glow={false} />
      </span>
      <span className="deed-wordmark-wrap">
        {tag != null && (
          <MeyTagBox brand="vanguard" color="red" size="sm" tint="#ff0066" className="deed-wake">
            {tag}
          </MeyTagBox>
        )}
        {wordmark ?? <MeyWordmark className="deed-wordmark" glow="none" />}
      </span>
      {creed != null && <span className="deed-creed">{creed}</span>}
    </div>
  );
}
