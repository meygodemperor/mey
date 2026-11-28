import { createRoot } from "react-dom/client";
import { MeyEye } from "../src/eye";
import { MeyGateway } from "../src/gateway";
import { MeyWordmark } from "../src/wordmark/MeyWordmark";
import type { MeyCoreElement, MeyElement } from "../src/elements";
import type { MeyMode } from "../src/brand/types";
import "../../font/css.css";

const params = new URLSearchParams(location.search);
const component = params.get("component") ?? "eye";
const element = (params.get("element") ?? "sun") as MeyElement;
const mode = (params.get("mode") ?? "light") as MeyMode;
const size = Number(params.get("size") ?? 200);

function App() {
  if (component === "gateway") {
    return <MeyGateway fluid />;
  }
  if (component === "wordmark") {
    return <MeyWordmark element={element} mode={mode} style={{ fontSize: size }} />;
  }
  return <MeyEye element={element as MeyCoreElement} fluid />;
}

createRoot(document.getElementById("root")!).render(<App />);
