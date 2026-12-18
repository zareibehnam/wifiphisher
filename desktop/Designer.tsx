import { useState, useRef } from "react";
import {
  ShieldCheck,
  Lightbulb,
  Eye,
  Download,
  FolderOpen,
  Monitor,
  Smartphone,
  RotateCcw,
  BookOpen,
  X,
} from "lucide-react";
import {
  content,
  example,
  fonts,
  keys,
  languages,
  layouts,
  palettes,
  sizes,
  valid,
  type Language,
  type Template,
} from "./template";
import "./designer.css";
const names = { en: "English", de: "German", fa: "Persian" };
const captions = {
  en: ["Training card", "What to notice", "Safer action"],
  de: ["Lernkarte", "Worauf achten?", "Sicher handeln"],
  fa: ["کارت آموزشی", "نکته مهم", "اقدام ایمن"],
};
const fields = {
  heading: "Title",
  scene: "Situation",
  signal: "What to notice",
  action: "Safer action",
};
function TeachingPoint({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: boolean;
}) {
  return (
    <section className="teach-point">
      <strong>
        {action ? <ShieldCheck /> : <Lightbulb />}
        {title}
      </strong>
      <div>{body}</div>
    </section>
  );
}
export function Card({ doc }: { doc: Template }) {
  const { language, text } = content(doc);
  const labels = captions[language];
  return (
    <div
      className="paper"
      dir={language === "fa" ? "rtl" : "ltr"}
      lang={language}
      style={{
        fontFamily: fonts[doc.font],
        fontSize: doc.size,
        color: palettes[doc.color],
      }}
    >
      <div className="paper-head">
        <strong>
          <BookOpen /> {labels[0]}
        </strong>
        <bdi>ORBIT · LAB</bdi>
      </div>
      <div className="paper-copy">
        <h3>{text.heading}</h3>
        <div>{text.scene}</div>
        <div className={"points " + doc.layout}>
          <TeachingPoint title={labels[1]} body={text.signal} action={false} />
          <TeachingPoint title={labels[2]} body={text.action} action />
        </div>
      </div>
    </div>
  );
}
export function Designer() {
  const [doc, set] = useState<Template>(example),
    [phone, width] = useState(false),
    [busy, wait] = useState(false),
    [message, say] = useState(""),
    [dirty, mark] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { language, text } = content(doc);
  const fallback = language !== doc.locale;
  const ok = valid(doc);
  function patch(change: Partial<Template>) {
    set({ ...doc, ...change });
    mark(true);
    say("");
  }
  function edit(k: keyof typeof fields, value: string) {
    patch({ copy: { ...doc.copy, [doc.locale]: { ...text, [k]: value } } });
  }
  function discard() {
    return !dirty || window.confirm("Replace your unsaved lesson card?");
  }
  async function transfer(save: boolean) {
    if (busy || (save && !ok)) return;
    wait(true);
    say("");
    try {
      if (save) {
        if (await window.lab.request("card-save", doc)) {
          mark(false);
          say("Card saved.");
        }
      } else {
        const result = await window.lab.request<Template | null>("card-open");
        if (result && valid(result) && discard()) {
          set(result);
          mark(false);
          say("Card opened.");
        }
      }
    } catch {
      say(
        save
          ? "Save failed. Choose a new .json filename."
          : "Cannot open this file. Select a valid Orbit v1 card up to 16 KiB.",
      );
    } finally {
      wait(false);
    }
  }
  const sizesUI = (
    <div className="source" role="group" aria-label="Preview width">
      <button id="card-wide" aria-pressed={!phone} onClick={() => width(false)}>
        <Monitor />
        Desktop
      </button>
      <button id="card-narrow" aria-pressed={phone} onClick={() => width(true)}>
        <Smartphone />
        Phone
      </button>
    </div>
  );
  return (
    <div className="designer">
      <div className="row wrap">
        <div>
          <h2>Training card designer</h2>
          <small>
            Plain text · Local JSON v1 · Save before leaving this page
          </small>
        </div>
        <div className="flex wrap">
          <button
            id="new-card"
            disabled={busy}
            onClick={() => {
              if (discard()) {
                set(example);
                say("");
                mark(false);
              }
            }}
          >
            <RotateCcw />
            Reset
          </button>
          <button
            id="open-card"
            disabled={busy}
            onClick={() => transfer(false)}
          >
            <FolderOpen />
            Import
          </button>
          <button
            id="save-card"
            className="primary"
            disabled={!ok || busy}
            onClick={() => transfer(true)}
          >
            <Download />
            Export JSON
          </button>
        </div>
      </div>
      <div role="status" id="card-status">
        {!ok
          ? "Use plain text in every field. Remove links, markup and empty values."
          : message}
      </div>
      <div className="design-grid">
        <fieldset className="panel edit-pane" disabled={busy}>
          <label className="row">
            Card language
            <select
              id="locale"
              value={doc.locale}
              onChange={(e) => patch({ locale: e.target.value as Language })}
            >
              {languages.map((l) => (
                <option key={l} value={l}>
                  {names[l]}
                </option>
              ))}
            </select>
          </label>
          {fallback && (
            <p id="fallback">
              English fallback. Edit to start a {names[doc.locale]} translation.
            </p>
          )}
          {keys.map((k) => (
            <label key={k}>
              {fields[k]}
              <textarea
                autoComplete="off"
                spellCheck={false}
                rows={k === "heading" ? 1 : 2}
                id={"copy-" + k}
                dir={doc.locale === "fa" ? "rtl" : "ltr"}
                lang={doc.locale}
                value={text[k]}
                maxLength={k === "heading" ? 90 : 300}
                onChange={(e) => edit(k, e.target.value)}
              />
            </label>
          ))}
          <div className="row">
            <small>Accent</small>
            <div className="flex">
              {(Object.keys(palettes) as (keyof typeof palettes)[]).map((c) => (
                <button
                  key={c}
                  title={c}
                  data-palette={c}
                  aria-label={c}
                  aria-pressed={doc.color === c}
                  style={{ background: palettes[c] }}
                  onClick={() => patch({ color: c })}
                />
              ))}
            </div>
          </div>
          <div className="type-row">
            <label>
              Font
              <select
                id="font"
                value={doc.font}
                onChange={(e) =>
                  patch({ font: e.target.value as Template["font"] })
                }
              >
                {Object.keys(fonts).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label>
              Size
              <select
                id="size"
                value={doc.size}
                onChange={(e) =>
                  patch({ size: Number(e.target.value) as Template["size"] })
                }
              >
                {sizes.map((s) => (
                  <option key={s} value={s}>
                    {s}px
                  </option>
                ))}
              </select>
            </label>
            <label>
              Layout
              <select
                id="layout"
                value={doc.layout}
                onChange={(e) =>
                  patch({ layout: e.target.value as Template["layout"] })
                }
              >
                {layouts.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
        <section className="panel canvas">
          <div className="row wrap">
            {sizesUI}
            <button
              id="expand-card"
              onClick={() => dialog.current?.showModal()}
            >
              <Eye />
              Preview
            </button>
          </div>
          <div className="dot-stage">
            <div className={phone ? "paper-box narrow" : "paper-box"}>
              <Card doc={doc} />
            </div>
          </div>
          <small>
            {dirty ? "Unsaved changes" : "Ready"} · {names[language]} ·{" "}
            {phone ? "390 px maximum" : "Fit to canvas"}
          </small>
        </section>
      </div>
      <dialog
        ref={dialog}
        aria-label="Training preview"
        className={phone ? "narrow" : ""}
      >
        <div className="row">
          <h2>{phone ? "Phone" : "Desktop"} preview</h2>
          <button
            aria-label="Close preview"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="paper-box">
          <Card doc={doc} />
        </div>
      </dialog>
    </div>
  );
}
