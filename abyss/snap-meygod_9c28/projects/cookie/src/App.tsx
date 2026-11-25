import { Container, MatrixBackground } from "@meygod/core";
import CookieFront from "./CookieFront";
import CookieBack from "./CookieBack";

/**
 * Mirrors landing `src/app/(site)/layout.tsx` + `festival/page.tsx`:
 * rain background, centered container, hero (front) then panel (back).
 * No studio chrome — the page itself is the label master.
 */
export default function App() {
  return (
    <MatrixBackground glow>
      <Container>
        <CookieFront />
        <section className="mb-16">
          <CookieBack />
        </section>
      </Container>
    </MatrixBackground>
  );
}
