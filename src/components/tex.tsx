import katex from "katex";

const cache = new Map<string, string>();

function render(src: string, block: boolean): string {
  const key = (block ? "B" : "I") + src;
  let html = cache.get(key);
  if (html === undefined) {
    html = katex.renderToString(src, { displayMode: block, throwOnError: false, strict: false });
    // Formulas with a slider's value in them are all different; don't keep them forever.
    if (cache.size > 2000) cache.clear();
    cache.set(key, html);
  }
  return html;
}

export function Tex({ src, block }: { src: string; block?: boolean }) {
  const html = { __html: render(src, !!block) };
  return block ? <div className="tex-block" dangerouslySetInnerHTML={html} /> : <span className="tex" dangerouslySetInnerHTML={html} />;
}

/** Inline maths as a tagged template: m`y' = ky`. Backslashes need no escaping. */
export const m = (strings: TemplateStringsArray, ...values: unknown[]) => <Tex src={String.raw(strings, ...values)} />;

/** The same on a line of its own. */
export const dm = (strings: TemplateStringsArray, ...values: unknown[]) => <Tex block src={String.raw(strings, ...values)} />;
