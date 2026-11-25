import { SITE } from "@gateway/lib/site";
import { FUND_EQUITY, FUND_ROWS, FUND_TOTAL } from "@gateway/lib/enterprises";
import { Foot, Head, Label, Sheet, money } from "./parts";

/** Sheet 10 — The Founding Fund: one pool, the raise table, the rules. */
export function GatewayFundSheet() {
  return (
    <Sheet label="MeyGateway — The Founding Fund">
      <Head kicker="The Fund" meta={`${money(FUND_TOTAL)} · ${FUND_EQUITY}% each`} />

      <h1 className="gwf-title gwf-fund-title">
        {SITE.fund.titleLead}
        <br />
        {SITE.fund.titleMark}
      </h1>

      <p className="gwf-fund-lede">{SITE.fund.lede}</p>
      <div className="gwf-attribution">{SITE.fund.attribution}</div>

      <section className="gwf-pool">
        <div className="gwf-pool__head">
          <span className="gwf-kicker">{SITE.fund.pool.kicker}</span>
          <h2 className="gwf-title gwf-title--sm">
            {SITE.fund.pool.titleLead} {SITE.fund.pool.titleMark}
          </h2>
        </div>

        <div className="gwf-pool__steps">
          {SITE.fund.pool.steps.map((step) => (
            <div className="gwf-step" key={step.n}>
              <span className="gwf-step__n">{step.n}</span>
              <span className="gwf-step__title">{step.title}</span>
              <p>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <table className="gwf-table">
        <thead>
          <tr>
            <th>Enterprise</th>
            <th>Equity</th>
            <th>Founding raise</th>
          </tr>
        </thead>
        <tbody>
          {FUND_ROWS.map((enterprise) => (
            <tr key={enterprise.element}>
              <td>{enterprise.name}</td>
              <td>{FUND_EQUITY}%</td>
              <td className="gwf-table__raise">{money(enterprise.raise)}</td>
            </tr>
          ))}
          <tr>
            <td>Total</td>
            <td>{FUND_EQUITY}% each</td>
            <td className="gwf-table__raise">{money(FUND_TOTAL)}</td>
          </tr>
        </tbody>
      </table>

      <p className="gwf-note">{SITE.fund.tableNote}</p>

      <div className="gwf-seeding">
        <Label>Seeding Rewards</Label>
        <p>{SITE.seeding.note}</p>
      </div>

      <p className="gwf-disclaimer">{SITE.community.disclaimer}</p>

      <Foot note="MeyGateway" right="One pool · All twelve" />
    </Sheet>
  );
}

export default GatewayFundSheet;
