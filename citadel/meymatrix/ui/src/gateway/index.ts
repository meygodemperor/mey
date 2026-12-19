// The raw element data lives in `./elements` — server-safe. Everything the
// browser renders comes from the client component.
export {
  GATEWAY_SEATS,
  GATEWAY_SEATLESS,
  GATEWAY_ELEMENTS,
  GATEWAY_ORDER,
  type MeyGatewaySeat,
  type MeyGatewayElement,
} from "./elements";

export {
  MeyGateway,
  GATEWAY_LAYOUT,
  GATEWAY_POSITIONS,
  GATEWAY_NUDGE,
  GATEWAY_X_SPACING,
  GATEWAY_Y_SPACING,
  GATEWAY_GLYPH_SLOT,
  GATEWAY_GLYPH_POSITIONS,
  GATEWAY_GLYPH_UNITS,
  GATEWAY_UNITS,
  GATEWAY_EXTENDED_UNITS,
  GATEWAY_WAY_GAP,
  GATEWAY_WAY_POSITION,
  gatewayEyeWidth,
  type MeyGatewayProps,
} from "./MeyGateway";
