import { AvatarEye } from "./vendored/eye";

/** Used until the Pi sends its saved pin (or with `?demo`). */
export const DEFAULT_PIN =
  "Hey Hero, come and chat with me as we’re building $meygateway$";

const GATEWAY_TOKEN = /(\$meygateway\$)/gi;

/** The inline MeyGateway lockup. "Mey" is Chakra Petch, "Gateway" is the
 * Space Grotesk way mark with the accent extrusion. */
function GatewayMark() {
  return (
    <span className="mey-gateway-mark">
      <span className="mey-gateway-mark__mey">Mey</span>
      <span className="mey-gateway-mark__gateway">Gateway</span>
    </span>
  );
}

/**
 * Pinned text is operator-authored, so it is rendered as text plus a small
 * token vocabulary. `$meygateway$` becomes the styled mark; everything else
 * stays literal (React escapes it).
 */
function PinnedText({ text }: { text: string }) {
  return (
    <>
      {text.split(GATEWAY_TOKEN).map((part, index) =>
        part.toLowerCase() === "$meygateway$" ? (
          <GatewayMark key={index} />
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * The pinned chat line. Always first, always visible — it never scrolls with
 * the log and it stays even when nobody has typed yet.
 */
export function PinnedMessage({ text = DEFAULT_PIN }: { text?: string }) {
  const message = text.trim() || DEFAULT_PIN;

  return (
    <div className="mey-stream-chat-pin">
      <span className="mey-stream-chat-pin-eye" aria-hidden="true">
        <AvatarEye label="" living />
      </span>
      <div className="mey-stream-chat-body">
        <p className="mey-stream-chat-meta">
          <span className="mey-stream-chat-pin-name">
            <span className="mey-stream-chat-pin-god">GOD</span>
            <span className="mey-stream-chat-pin-emperor">Emperor</span>
          </span>
          <span className="mey-stream-chat-pin-tag">pinned</span>
        </p>
        <p className="mey-stream-chat-text">
          <PinnedText text={message} />
        </p>
      </div>
    </div>
  );
}
