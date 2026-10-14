"use client";

import { Fragment, useEffect } from "react";
import { MeyCard, MeyInspiration, MeyMasterTitle } from "@meygod/core";
import { MEYVANGUARD_CONFIG, MeyWordmark } from "@meyvanguard/core";
import MeyVanguardNav from "@/components/MeyVanguardNav";
import MeyVanguardFooter from "@/components/MeyVanguardFooter";
import { PARTS, PREAMBLE } from "@/lib/constitution";
import "./constitution.css";

/** Global clause numbers across the whole document (Clause 1 … 59). */
const CLAUSE_NUMBER: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  let n = 0;
  for (const part of PARTS) for (const clause of part.clauses) map[clause.id] = ++n;
  return map;
})();

/** Render text, drawing every "MeyVanguard" through the branded MeyWordmark lockup. */
function RichText({ text }: { text: string }) {
  const parts = text.split("MeyVanguard");
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && <MeyWordmark className="const-mark" glow="none" />}
        </Fragment>
      ))}
    </>
  );
}

export default function ConstitutionPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "The Constitution — MeyVanguard";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <MeyInspiration
      config={MEYVANGUARD_CONFIG}
      nav={({ motion, brand }) => <MeyVanguardNav motion={motion} brand={brand} />}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => <MeyVanguardFooter />}
    >
      <div className="const-stage">
        <header className="const-header">
          <MeyMasterTitle brand="vanguard" qr={false} />
          <h1 className="const-title shiny-text">The Constitution</h1>
          <p className="const-sub">
            Power to the people, by its heroes. Adopted as the founding law of the movement —
            the authority structure, the Agencies, the Platform, and the stewardship that holds
            every office in trust.
          </p>
        </header>

        <div className="const-body">
          <aside className="const-toc">
            <nav className="const-toc-inner" aria-label="Constitution contents">
              <p className="const-toc-title">Contents</p>
              <ol>
                <li>
                  <a href="#preamble">Preamble</a>
                </li>
                {PARTS.map((part) => (
                  <li key={part.id}>
                    <a href={`#${part.id}`}>
                      <span className="const-toc-part">{part.label}</span>
                      <RichText text={part.title} />
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="const-doc">
            <MeyCard brand="vanguard" className="const-preamble">
              {PREAMBLE.map((p, i) => (
                <p key={i}>
                  <RichText text={p} />
                </p>
              ))}
            </MeyCard>

            {PARTS.map((part) => (
              <section key={part.id} id={part.id} className="const-part">
                <div className="const-part-head">
                  <span className="const-part-label">{part.label}</span>
                  <h2>
                    <RichText text={part.title} />
                  </h2>
                </div>

                {part.clauses.map((clause) => (
                  <div key={clause.id} id={clause.id} className="const-clause">
                    <h3>
                      <span className="const-clause-num">
                        Clause {CLAUSE_NUMBER[clause.id]}
                      </span>
                      <span>
                        <RichText text={clause.title} />
                      </span>
                    </h3>

                    {clause.lead && (
                      <p>
                        <RichText text={clause.lead} />
                      </p>
                    )}

                    {clause.items && (
                      <ol className="const-items">
                        {clause.items.map((item, j) => (
                          <li key={j}>
                            <span className="const-marker">{item.n ? `${item.n}.` : "·"}</span>
                            <span>
                              <RichText text={item.text} />
                              {item.bullets && (
                                <ul className="const-bullets">
                                  {item.bullets.map((b, k) => (
                                    <li key={k}>
                                      <RichText text={b} />
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {clause.paras?.map((p, j) => (
                      <p key={j}>
                        <RichText text={p} />
                      </p>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </article>
        </div>
      </div>
    </MeyInspiration>
  );
}
