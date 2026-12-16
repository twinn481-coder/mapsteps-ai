import { Fragment } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

const pattern = /\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)/g;

function renderFormula(expression: string, displayMode: boolean) {
  return katex.renderToString(expression.trim(), { displayMode, throwOnError: false, trust: false, strict: "ignore" });
}

export function MathText({ text }: { text: string }) {
  const parts: JSX.Element[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(<Fragment key={key++}>{text.slice(last, index)}</Fragment>);
    const display = match[1] !== undefined || match[2] !== undefined;
    const expression = match[1] ?? match[2] ?? match[3] ?? "";
    parts.push(<span key={key++} className={display ? "math-display" : "math-inline"} dangerouslySetInnerHTML={{ __html: renderFormula(expression, display) }} />);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}
