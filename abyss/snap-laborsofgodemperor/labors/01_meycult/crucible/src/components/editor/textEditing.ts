import Konva from "konva";

interface TextEditorOptions {
  textNode: Konva.Text;
  onCommit: (text: string) => void;
  stage: Konva.Stage;
}

export function createTextEditor({ textNode, onCommit, stage }: TextEditorOptions) {
  textNode.hide();
  const layer = textNode.getLayer();
  if (layer) layer.batchDraw();

  const textPosition = textNode.absolutePosition();
  const stageBox = stage.container().getBoundingClientRect();
  const scale = stage.scaleX();

  const textarea = document.createElement("textarea");
  textarea.value = textNode.text();
  textarea.style.position = "absolute";
  textarea.style.top = `${stageBox.top + textPosition.y + stage.y()}px`;
  textarea.style.left = `${stageBox.left + textPosition.x + stage.x()}px`;
  textarea.style.width = `${textNode.width() * scale}px`;
  textarea.style.padding = "4px";
  textarea.style.margin = "0";
  textarea.style.background = "rgba(0,0,0,0.8)";
  textarea.style.color = textNode.fill() as string;
  textarea.style.fontSize = `${textNode.fontSize() * scale}px`;
  textarea.style.fontFamily = textNode.fontFamily();
  textarea.style.fontWeight = textNode.fontStyle() || "normal";
  textarea.style.lineHeight = String(textNode.lineHeight() || 1.2);
  textarea.style.textAlign = (textNode.align() as string) || "left";
  textarea.style.border = "2px solid #22e06a";
  textarea.style.borderRadius = "4px";
  textarea.style.outline = "none";
  textarea.style.resize = "none";
  textarea.style.overflow = "hidden";
  textarea.style.zIndex = "1000";
  textarea.style.fontVariantLigatures = "none";
  textarea.style.tabSize = "2";

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  const remove = () => {
    if (document.body.contains(textarea)) {
      document.body.removeChild(textarea);
    }
    textNode.show();
    if (layer) layer.batchDraw();
  };

  textarea.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      remove();
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onCommit(textarea.value);
      remove();
    }
  });

  textarea.addEventListener("blur", () => {
    onCommit(textarea.value);
    remove();
  });
}
