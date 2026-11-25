"use client";

import { useState } from "react";
import { MeyModal } from "@meygod/ui";
import { elementMeta } from "@meymatrix/ui/elements";
import { MeyQR, MeyAxialCards } from "@meymatrix/ui";
import {
  MeyControlShell,
  MeyControlTabs,
  MeyCoinTile,
  MeyControlTable,
  MeyTarotCard,
  MeyCultButton,
  MeyCultTablet,
  MeyCryptoName,
  getCult,
  getCultDepth,
  getCultLore,
} from "@meycult/core";
import {
  COIN_BY_CRYPTO,
  WALLET,
  depositUsdc,
  withdrawUsdc,
} from "@meycult/mock";
import { useMeyMock } from "@/lib/useMeyMock";
import SiteShell from "@/components/SiteShell";

const TABS = [
  { id: "wallet", label: "Wallet" },
  { id: "inventory", label: "Inventory" },
];

const ACTIVE = "var(--color-accent)";

const fmtUsdc = (n: number) =>
  n.toLocaleString(undefined, {
    maximumFractionDigits: n < 100 ? 2 : 0,
  });

/** /treasury — MeyMandala's control: the wallet and the inventory. */
export default function TreasuryPage() {
  const cult = getCult("mandala");
  const depth = getCultDepth("mandala");
  const [tab, setTab] = useState("wallet");

  return (
    <SiteShell cult="mandala">
      <MeyControlShell
        cult={cult}
        intro={depth.intro}
        tabs={<MeyControlTabs tabs={TABS} value={tab} onChange={setTab} color={cult.color} />}
      >
        {tab === "wallet" ? <WalletTab /> : <InventoryTab />}
        <KeeperWay />
      </MeyControlShell>
    </SiteShell>
  );
}

function WalletTab() {
  const { state, balances, holdings, totalUsd } = useMeyMock();
  const [copied, setCopied] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(WALLET.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  }

  const rows = state.ledger.map((e) => {
    const coin = COIN_BY_CRYPTO[e.coin];
    return [
      new Date(e.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      <span className="uppercase tracking-wider text-text-muted">{e.type}</span>,
      e.coin === "USDC" ? (
        <span className="font-mono text-text">USDC</span>
      ) : coin ? (
        <MeyCryptoName crypto={coin.crypto} color={coin.color} />
      ) : (
        "—"
      ),
      <span style={{ color: e.amount < 0 ? "var(--color-danger)" : "var(--color-success)" }}>
        {e.amount > 0 ? "+" : ""}
        {e.amount}
      </span>,
      <span className="font-mono text-text-muted">{fmtUsdc(e.balanceAfter)}</span>,
      <span
        className="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider"
        style={{
          color: e.status === "pending" ? "var(--color-warning)" : "var(--color-text-muted)",
          border: `1px solid ${e.status === "pending" ? "var(--color-warning)" : "var(--color-line)"}55`,
        }}
      >
        {e.status}
      </span>,
    ];
  });

  const renderTile = (row: (typeof balances)[number]) => (
    <MeyCoinTile
      crypto={row.coin.crypto}
      name={row.coin.name}
      color={row.coin.color}
      eye={row.coin.eye}
      amount={row.amount}
      usdc={row.value}
      change={row.change24h}
    />
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Settlement currency */}
      <section className="grid gap-4 sm:grid-cols-[1.1fr_1fr]">
        <div className="relative overflow-hidden rounded-2xl border border-line/50 bg-black/35 p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-text-muted">
                Settlement currency
              </p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl text-white" style={{ fontFamily: "var(--font-heading)" }}>
                  {fmtUsdc(state.usdc)}
                </span>
                <span className="font-mono text-sm text-text-muted">USDC</span>
              </p>
              <p className="mt-1 text-[11px] text-text-muted">
                {WALLET.chain} · portfolio {fmtUsdc(totalUsd)} USDC
              </p>
            </div>
            <div className="shrink-0 rounded-lg bg-[#FFF9DB] p-1.5">
              <MeyQR
                url={WALLET.address}
                element="fire"
                size={78}
                fg="#1a0b0b"
                bg="#FFF9DB"
                plaque="#FFF9DB"
                label="Wallet address QR"
              />
            </div>
          </div>

          <p className="mt-4 break-all font-mono text-[11px] text-text-muted">{WALLET.address}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <MeyCultButton variant="accent" size="sm" onClick={() => setDepositOpen(true)}>
              Deposit
            </MeyCultButton>
            <MeyCultButton variant="ghost" size="sm" onClick={() => setWithdrawOpen(true)}>
              Withdraw
            </MeyCultButton>
            <MeyCultButton variant="ghost" size="sm" onClick={copy}>
              {copied ? "Copied" : "Copy address"}
            </MeyCultButton>
          </div>

          {WALLET.simulated && (
            <p className="mt-3 text-[11px] text-text-muted">
              Ledger-simulated during early access — on-chain at the mainnet rite.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-line/50 bg-black/35 p-5">
          <p className="text-[10px] uppercase tracking-[0.22em] text-text-muted">Holdings value</p>
          <p className="mt-2 text-4xl text-text" style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}>
            {fmtUsdc(holdings)}
          </p>
          <p className="mt-1 text-[11px] text-text-muted">USDC across all seven cult coins.</p>
          <p className="mt-4 text-[11px] italic leading-relaxed text-text-muted">
            “Nothing kept is owned; everything kept is owed.”
          </p>
        </div>
      </section>

      {/* Holdings */}
      <section>
        <header className="mb-3 text-center">
          <h2
            className="text-sm font-bold uppercase tracking-[0.18em]"
            style={{ fontFamily: "var(--font-heading)", color: ACTIVE }}
          >
            The seven holdings
          </h2>
          <p className="mt-1 text-[11px] text-text-muted">
            One balance per cult, seated by its element — the coin fires that cult’s verb.
          </p>
        </header>

        {/* Axial seating on ≥sm */}
        <div className="hidden sm:block">
          <div className="mx-auto w-full max-w-[720px]">
            <MeyAxialCards
              origin="sun"
              fluid
              label="The seven holdings"
              renderCard={(element) => {
                const row = balances.find((b) => b.coin.element === element);
                return row ? renderTile(row) : null;
              }}
            />
          </div>
        </div>

        {/* Grid on phones */}
        <div className="grid gap-3 sm:hidden">
          {balances.map((row) => (
            <div key={row.coin.crypto}>{renderTile(row)}</div>
          ))}
        </div>
      </section>

      {/* Ledger */}
      <section>
        <header className="mb-3">
          <h2
            className="text-sm font-bold uppercase tracking-[0.18em]"
            style={{ fontFamily: "var(--font-heading)", color: ACTIVE }}
          >
            The temple ledger
          </h2>
          <p className="mt-1 text-[11px] text-text-muted">
            Every charge, reading and settlement. The ledger never forgets.
          </p>
        </header>
        <MeyCultTablet>
          <MeyControlTable
            color={getCult("mandala").color}
            columns={[
              { label: "Date", width: "14%" },
              { label: "Type", width: "14%" },
              { label: "Coin", width: "22%" },
              { label: "Amount", width: "14%", align: "right" },
              { label: "Balance", width: "14%", align: "right" },
              { label: "Status", width: "14%" },
            ]}
            rows={rows}
          />
        </MeyCultTablet>
      </section>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} onCopied={copy} copied={copied} />
      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        max={state.usdc}
      />
    </div>
  );
}

function DepositModal({
  open,
  onClose,
  onCopied,
  copied,
}: {
  open: boolean;
  onClose: () => void;
  onCopied: () => void;
  copied: boolean;
}) {
  return (
    <MeyModal
      open={open}
      onClose={onClose}
      title="Deposit USDC"
      description="Fund your oracle on Base. Send only USDC — other assets may be lost."
      size="sm"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-xl bg-[#FFF9DB] p-3">
          <MeyQR
            url={WALLET.address}
            element="fire"
            size={180}
            fg="#1a0b0b"
            bg="#FFF9DB"
            plaque="#FFF9DB"
            label="Wallet address QR"
          />
        </div>
        <p className="break-all text-center font-mono text-[11px] text-text-muted">
          {WALLET.address}
        </p>
        <MeyCultButton variant="ghost" size="sm" onClick={onCopied}>
          {copied ? "Copied" : "Copy address"}
        </MeyCultButton>
        <p className="text-center text-[11px] text-text-muted">
          Ledger-simulated in early access. A demo deposit adds 250 USDC.
        </p>
      </div>
      <div className="mt-4 flex justify-center">
        <MeyCultButton
          variant="accent"
          size="md"
          onClick={() => {
            depositUsdc(250);
            onClose();
          }}
        >
          Simulate +250 USDC deposit
        </MeyCultButton>
      </div>
    </MeyModal>
  );
}

function WithdrawModal({
  open,
  onClose,
  max,
}: {
  open: boolean;
  onClose: () => void;
  max: number;
}) {
  const [amount, setAmount] = useState("");
  const value = Math.min(max, Math.max(0, Math.floor(Number(amount) || 0)));

  return (
    <MeyModal
      open={open}
      onClose={onClose}
      title="Withdraw USDC"
      description="Move USDC out to an external Base wallet."
      size="sm"
    >
      <label className="flex flex-col gap-1 text-left">
        <span className="text-xs uppercase tracking-wider text-text-muted">
          Amount · available {fmtUsdc(max)} USDC
        </span>
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 font-mono text-sm text-text outline-none focus:border-accent"
        />
      </label>
      <div className="mt-3 flex gap-2">
        {[100, 250].map((q) => (
          <MeyCultButton key={q} variant="ghost" size="xs" onClick={() => setAmount(String(q))}>
            {q}
          </MeyCultButton>
        ))}
        <MeyCultButton variant="ghost" size="xs" onClick={() => setAmount(String(Math.floor(max)))}>
          Max
        </MeyCultButton>
      </div>
      <div className="mt-4 flex justify-end">
        <MeyCultButton
          variant="accent"
          size="md"
          disabled={value <= 0}
          onClick={() => {
            withdrawUsdc(value);
            setAmount("");
            onClose();
          }}
        >
          Withdraw
        </MeyCultButton>
      </div>
    </MeyModal>
  );
}

function InventoryTab() {
  const { state } = useMeyMock();
  const tarot = state.inventory.filter((i) => i.kind === "tarot");
  const relics = state.inventory.filter((i) => i.kind === "relic");

  return (
    <div className="flex flex-col gap-8">
      <p className="text-[11px] italic text-text-muted">
        “The archive is not a hoard. It is a garden — copy, or watch it rot.”
      </p>

      <section>
        <header className="mb-3">
          <h2
            className="text-sm font-bold uppercase tracking-[0.18em]"
            style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}
          >
            Tarot · {tarot.length}
          </h2>
          <p className="mt-1 text-[11px] text-text-muted">
            Support mods, socketed into relics. Art lands after early access.
          </p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tarot.map((item) =>
            item.kind === "tarot" ? (
              <MeyTarotCard
                key={item.id}
                name={item.name}
                element={item.element}
                tier={item.tier}
                rarity={item.rarity}
                description={item.description}
              />
            ) : null,
          )}
        </div>
      </section>

      <section>
        <header className="mb-3">
          <h2
            className="text-sm font-bold uppercase tracking-[0.18em]"
            style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}
          >
            Relics · {relics.length}
          </h2>
          <p className="mt-1 text-[11px] text-text-muted">
            The bases a hero carries — each relic decides how many tarot it holds.
          </p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {relics.map((item) => {
            if (item.kind !== "relic") return null;
            const accent = elementMeta(item.element).accent;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border p-3"
                style={{ borderColor: `${accent}44`, background: "rgba(0,0,0,0.28)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ fontFamily: "var(--font-mono)", color: accent }}
                  >
                    {item.slotType}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-text-muted">
                    {item.tarotSlots} tarot
                  </span>
                </div>
                <h3
                  className="text-sm font-bold uppercase tracking-wide text-white"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {item.name}
                </h3>
                <p className="text-[11px] leading-relaxed text-text-muted">{item.description}</p>
                <p className="mt-auto text-[10px] uppercase tracking-wider text-text-muted">
                  {item.equippedOn ? `Socketed: ${item.equippedOn}` : "Unsocketed"}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <p className="text-[11px] text-text-muted">
        Items are held as cards now — every card becomes an NFT at the mainnet rite.
      </p>
    </div>
  );
}

function KeeperWay() {
  const lore = getCultLore("mandala");
  const depth = getCultDepth("mandala");
  const doctrine = depth.sections[0];

  return (
    <div
      className="mt-12 rounded-xl border p-5"
      style={{ borderColor: "rgba(34,224,106,0.25)", background: "rgba(0,0,0,0.3)" }}
    >
      <p
        className="text-[10px] font-bold uppercase tracking-[0.22em]"
        style={{ fontFamily: "var(--font-mono)", color: "#22e06a" }}
      >
        The keeper’s way
      </p>
      <p className="mt-2 text-base italic text-text">{lore.creed}</p>

      {doctrine && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {doctrine.lines.slice(0, 2).map((line) => (
            <li key={line} className="flex gap-3 text-xs leading-relaxed text-text-muted">
              <span aria-hidden="true" style={{ color: "#22e06a" }}>
                ◆
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs italic text-text">
        {depth.tongue.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <a
        href="/occult"
        className="mt-4 inline-block text-xs uppercase tracking-wider text-text-muted hover:text-text"
      >
        Read the full way in the Occult →
      </a>
    </div>
  );
}
