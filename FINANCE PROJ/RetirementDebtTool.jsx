import { useState, useMemo } from "react";

// ─────────────────────────────────────────────
// DEVELOPER NOTES
// This component is a UX shell. Sections marked
// [CALC] are where you plug in your calculation
// logic. Everything else is UI / state.
// ─────────────────────────────────────────────

// [CALC] ── Replace this entire function with your
// real financial projection engine.
// Inputs mirror the user's slider values.
// Outputs are the numbers shown in the results screens.
function calculateScenarios(inputs) {
  const {
    annualIncome,
    monthlyTakehome,
    contributionPct,        // e.g. 8 = 8%
    employerMatchPct,       // e.g. 4 = 4%
    retirementAge,
    loanBalance,
    loanInterestRate,       // e.g. 6.5 = 6.5%
    monthlyLoanPayment,
    riskTolerance,          // "conservative" | "moderate" | "aggressive"
    currentAge,             // [CALC] add a currentAge input if needed
  } = inputs;

  // [CALC] Map risk tolerance to expected annual return
  const annualReturnRate = {
    conservative: 0.05,
    moderate: 0.07,
    aggressive: 0.09,
  }[riskTolerance];

  const yearsToRetirement = retirementAge - (currentAge || 29);
  const monthlyIncome = monthlyTakehome;
  const monthlyContribution = (annualIncome / 12) * (contributionPct / 100);
  const monthlyMatch = (annualIncome / 12) * (Math.min(contributionPct, employerMatchPct) / 100);

  // ── PATH A: Keep contributions, normal loan payments ──
  // [CALC] Replace with real compound growth formula
  const pathARetirementSavings = Math.round(
    (monthlyContribution + monthlyMatch) *
    (((Math.pow(1 + annualReturnRate / 12, yearsToRetirement * 12) - 1) / (annualReturnRate / 12)))
  );

  // [CALC] Replace with real amortization calc
  const pathAMonthsToPayoff = Math.round(
    -Math.log(1 - (loanBalance * (loanInterestRate / 100 / 12)) / monthlyLoanPayment) /
    Math.log(1 + loanInterestRate / 100 / 12)
  );
  const pathATotalInterest = Math.round(
    monthlyLoanPayment * pathAMonthsToPayoff - loanBalance
  );
  const pathAPayoffYear = new Date().getFullYear() + Math.ceil(pathAMonthsToPayoff / 12);

  // ── PATH B: Reduce contributions, aggressive loan payoff ──
  // [CALC] Define what "reduced contribution" means — e.g. drop to employer match floor
  const pathBContributionPct = Math.min(contributionPct, employerMatchPct);
  const pathBMonthlyContribution = (annualIncome / 12) * (pathBContributionPct / 100);
  const pathBMonthlyMatch = (annualIncome / 12) * (Math.min(pathBContributionPct, employerMatchPct) / 100);
  const pathBExtraToLoan = monthlyContribution - pathBMonthlyContribution;
  const pathBMonthlyLoanPayment = monthlyLoanPayment + pathBExtraToLoan;

  const pathBRetirementSavings = Math.round(
    (pathBMonthlyContribution + pathBMonthlyMatch) *
    (((Math.pow(1 + annualReturnRate / 12, yearsToRetirement * 12) - 1) / (annualReturnRate / 12)))
  );

  const pathBMonthsToPayoff = Math.round(
    -Math.log(1 - (loanBalance * (loanInterestRate / 100 / 12)) / pathBMonthlyLoanPayment) /
    Math.log(1 + loanInterestRate / 100 / 12)
  );
  const pathBTotalInterest = Math.round(
    pathBMonthlyLoanPayment * pathBMonthsToPayoff - loanBalance
  );
  const pathBPayoffYear = new Date().getFullYear() + Math.ceil(pathBMonthsToPayoff / 12);

  const retirementGap = pathARetirementSavings - pathBRetirementSavings;
  const interestSaved = pathATotalInterest - pathBTotalInterest;
  const yearsSooner = Math.round((pathAMonthsToPayoff - pathBMonthsToPayoff) / 12);

  // [CALC] Add logic for which path to recommend
  const recommendedPath = pathARetirementSavings > pathBRetirementSavings ? "A" : "B";

  return {
    pathA: {
      retirementSavings: pathARetirementSavings,
      payoffYear: pathAPayoffYear,
      totalInterest: pathATotalInterest,
      monthlyContribution: Math.round(monthlyContribution),
      monthlyMatch: Math.round(monthlyMatch),
      monthlyLoanPayment: Math.round(monthlyLoanPayment),
      freeCashFlow: Math.round(monthlyIncome - monthlyContribution - monthlyLoanPayment),
      monthsToPayoff: pathAMonthsToPayoff,
    },
    pathB: {
      retirementSavings: pathBRetirementSavings,
      payoffYear: pathBPayoffYear,
      totalInterest: pathBTotalInterest,
      monthlyContribution: Math.round(pathBMonthlyContribution),
      monthlyMatch: Math.round(pathBMonthlyMatch),
      monthlyLoanPayment: Math.round(pathBMonthlyLoanPayment),
      freeCashFlow: Math.round(monthlyIncome - pathBMonthlyContribution - pathBMonthlyLoanPayment),
      monthsToPayoff: pathBMonthsToPayoff,
    },
    summary: {
      retirementGap,
      interestSaved,
      yearsSooner,
      recommendedPath,
      annualMatchValue: Math.round(monthlyMatch * 12),
      loanRateVsReturn: annualReturnRate * 100 > loanInterestRate,
    },
  };
}

// ─── Formatting helpers ───────────────────────
const fmt = {
  currency: (n) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n),
  pct: (n) => `${n}%`,
  year: (n) => String(n),
};

// ─── Sub-components ───────────────────────────

function SliderField({ label, value, min, max, step, onChange, format }) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
        <span style={{ color: "var(--color-text-secondary)" }}>{label}</span>
        <span style={{ fontWeight: 500, color: "var(--color-text-primary)" }}>
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", display: "block" }}
      />
    </div>
  );
}

function MetricCard({ label, value, sub }) {
  return (
    <div style={{
      background: "var(--color-background-secondary)",
      borderRadius: "var(--border-radius-md)",
      padding: ".85rem 1rem",
    }}>
      <div style={{ fontSize: 12, color: "var(--color-text-tertiary)", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 500, color: "var(--color-text-primary)" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function StepPills({ current }) {
  const steps = ["1 Your situation", "2 Compare options", "3 Summary"];
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: "1.5rem" }}>
      {steps.map((s, i) => (
        <div key={s} style={{
          fontSize: 12,
          fontWeight: 500,
          padding: "4px 14px",
          borderRadius: 99,
          border: "0.5px solid var(--color-border-tertiary)",
          background: i === current ? "#378ADD" : "transparent",
          color: i === current ? "#fff" : "var(--color-text-secondary)",
        }}>{s}</div>
      ))}
    </div>
  );
}

function RowItem({ label, value, highlight }) {
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "8px 0",
      borderBottom: "0.5px solid var(--color-border-tertiary)",
      fontSize: 13,
    }}>
      <span style={{ color: "var(--color-text-secondary)" }}>{label}</span>
      <span style={{
        fontWeight: 500,
        color: highlight === "good" ? "#3B6D11" : highlight === "warn" ? "#854F0B" : "var(--color-text-primary)",
      }}>{value}</span>
    </div>
  );
}

// ─── Screen 1: Input ──────────────────────────
function InputScreen({ inputs, setInputs, onNext }) {
  const set = (key) => (val) => setInputs((prev) => ({ ...prev, [key]: val }));

  return (
    <div>
      <StepPills current={0} />
      <div style={{ fontSize: 16, fontWeight: 500, marginBottom: ".35rem" }}>Tell us about your finances</div>
      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: "1.5rem" }}>
        We'll model two scenarios side by side — no account access needed.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-tertiary)", marginBottom: "1rem", textTransform: "uppercase", letterSpacing: ".05em" }}>Retirement</div>
          <SliderField label="Annual income" value={inputs.annualIncome} min={20000} max={300000} step={1000} onChange={set("annualIncome")} format={fmt.currency} />
          <SliderField label="Monthly take-home pay" value={inputs.monthlyTakehome} min={1000} max={15000} step={100} onChange={set("monthlyTakehome")} format={fmt.currency} />
          <SliderField label="Retirement contribution" value={inputs.contributionPct} min={0} max={30} step={1} onChange={set("contributionPct")} format={fmt.pct} />
          <SliderField label="Employer match" value={inputs.employerMatchPct} min={0} max={10} step={0.5} onChange={set("employerMatchPct")} format={fmt.pct} />
          <SliderField label="Target retirement age" value={inputs.retirementAge} min={55} max={75} step={1} onChange={set("retirementAge")} format={fmt.year} />

          {/* [CALC] Add current age input if needed for projection accuracy */}
          <SliderField label="Current age" value={inputs.currentAge} min={18} max={60} step={1} onChange={set("currentAge")} format={fmt.year} />
        </div>

        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-tertiary)", marginBottom: "1rem", textTransform: "uppercase", letterSpacing: ".05em" }}>Student debt</div>
          <SliderField label="Loan balance" value={inputs.loanBalance} min={1000} max={200000} step={500} onChange={set("loanBalance")} format={fmt.currency} />
          <SliderField label="Interest rate" value={inputs.loanInterestRate} min={1} max={15} step={0.1} onChange={set("loanInterestRate")} format={(v) => `${v.toFixed(1)}%`} />
          <SliderField label="Monthly payment" value={inputs.monthlyLoanPayment} min={50} max={3000} step={10} onChange={set("monthlyLoanPayment")} format={fmt.currency} />

          <div style={{ marginBottom: "1.25rem" }}>
            <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 8 }}>Risk tolerance</div>
            <div style={{ display: "flex", gap: 8 }}>
              {["conservative", "moderate", "aggressive"].map((r) => (
                <button
                  key={r}
                  onClick={() => set("riskTolerance")(r)}
                  style={{
                    flex: 1,
                    fontSize: 12,
                    padding: "6px 0",
                    borderRadius: "var(--border-radius-md)",
                    border: "0.5px solid var(--color-border-secondary)",
                    background: inputs.riskTolerance === r ? "var(--color-background-secondary)" : "var(--color-background-primary)",
                    fontWeight: inputs.riskTolerance === r ? 500 : 400,
                    color: "var(--color-text-primary)",
                    cursor: "pointer",
                    textTransform: "capitalize",
                  }}
                >{r}</button>
              ))}
            </div>
          </div>

          <button
            onClick={onNext}
            style={{
              width: "100%",
              marginTop: "1rem",
              padding: "10px",
              borderRadius: "var(--border-radius-md)",
              border: "0.5px solid var(--color-border-secondary)",
              background: "var(--color-background-primary)",
              fontSize: 14,
              fontWeight: 500,
              color: "var(--color-text-primary)",
              cursor: "pointer",
            }}
          >Compare my options →</button>
        </div>
      </div>
    </div>
  );
}

// ─── Screen 2: Results ────────────────────────
function ResultsScreen({ results, inputs, onBack, onNext }) {
  const { pathA, pathB, summary } = results;
  const recommended = summary.recommendedPath;

  const CompareCol = ({ path, data, label, isRecommended }) => (
    <div style={{
      flex: 1,
      background: "var(--color-background-primary)",
      border: isRecommended ? "2px solid #378ADD" : "0.5px solid var(--color-border-tertiary)",
      borderRadius: "var(--border-radius-lg)",
      padding: "1.25rem",
    }}>
      <div style={{
        display: "inline-block",
        fontSize: 11,
        fontWeight: 500,
        padding: "3px 10px",
        borderRadius: "var(--border-radius-md)",
        background: isRecommended ? "#E6F1FB" : "var(--color-background-secondary)",
        color: isRecommended ? "#0C447C" : "var(--color-text-secondary)",
        marginBottom: ".75rem",
      }}>
        {isRecommended ? `Recommended — ${label}` : label}
      </div>

      <div style={{ fontSize: 15, fontWeight: 500, marginBottom: ".35rem" }}>
        {path === "A" ? "Keep contributing, pay loan normally" : "Reduce contributions, pay loan aggressively"}
      </div>
      <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
        {path === "A"
          ? `Maintain ${inputs.contributionPct}% retirement contribution. Continue standard loan payments of ${fmt.currency(data.monthlyLoanPayment)}/mo.`
          : `Drop to ${inputs.employerMatchPct}% contribution (match floor). Add extra ${fmt.currency(data.monthlyLoanPayment - inputs.monthlyLoanPayment)}/mo to loan.`
        }
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: "1rem" }}>
        <MetricCard label="Retirement at target age" value={fmt.currency(data.retirementSavings)} />
        <MetricCard label="Loan paid off" value={fmt.year(data.payoffYear)} />
        <MetricCard label="Total interest paid" value={fmt.currency(data.totalInterest)} />
      </div>

      <RowItem label="Monthly retirement contribution" value={fmt.currency(data.monthlyContribution)} />
      <RowItem
        label="Employer match captured"
        value={`${fmt.currency(data.monthlyMatch)} / mo`}
        highlight={path === "A" ? "good" : data.monthlyMatch < pathA.monthlyMatch ? "warn" : "good"}
      />
      <RowItem label="Monthly loan payment" value={fmt.currency(data.monthlyLoanPayment)} />
      <RowItem label="Free cash flow" value={fmt.currency(data.freeCashFlow)} />
    </div>
  );

  return (
    <div>
      <StepPills current={1} />
      <div style={{ fontSize: 16, fontWeight: 500, marginBottom: ".35rem" }}>Your two paths</div>
      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: "1.25rem" }}>
        Based on your inputs — current age {inputs.currentAge}, retiring at {inputs.retirementAge}, {inputs.riskTolerance} risk
      </p>

      {/* Key insight banner */}
      <div style={{
        background: "#E6F1FB",
        borderRadius: "var(--border-radius-md)",
        padding: ".85rem 1rem",
        fontSize: 13,
        color: "#0C447C",
        marginBottom: "1.25rem",
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
      }}>
        {/* [CALC] Update this copy dynamically based on summary.recommendedPath and key factors */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#185FA5" strokeWidth="1.5" style={{ flexShrink: 0, marginTop: 1 }}>
          <circle cx="8" cy="8" r="6" /><line x1="8" y1="7" x2="8" y2="11" /><circle cx="8" cy="5.5" r="0.75" fill="#185FA5" stroke="none" />
        </svg>
        <span>
          {recommended === "A"
            ? <>Path A is estimated to leave you <strong>{fmt.currency(Math.abs(summary.retirementGap))} more</strong> at retirement, primarily because your employer match doubles the value of every dollar you contribute.</>
            : <>Path B leaves you <strong>{fmt.currency(Math.abs(summary.retirementGap))} more</strong> at retirement due to your loan's high interest rate outpacing expected investment returns.</>
          }
        </span>
      </div>

      <div style={{ display: "flex", gap: 16, marginBottom: "1rem" }}>
        <CompareCol path="A" data={pathA} label="Path A" isRecommended={recommended === "A"} />
        <CompareCol path="B" data={pathB} label="Path B" isRecommended={recommended === "B"} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <button onClick={onBack} style={{ fontSize: 13, padding: "9px 20px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-secondary)", cursor: "pointer" }}>← Back</button>
        <button onClick={onNext} style={{ fontSize: 13, fontWeight: 500, padding: "9px 20px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", cursor: "pointer" }}>See full summary →</button>
      </div>
    </div>
  );
}

// ─── Screen 3: Plain-language summary ─────────
function SummaryScreen({ results, inputs, onBack }) {
  const { summary } = results;

  // [CALC] These insights are driven by the summary object.
  // Add more conditions here as your logic becomes richer.
  const insights = [
    {
      primary: true,
      title: `Your employer match is worth ${fmt.currency(summary.annualMatchValue)} per year — don't leave it on the table`,
      body: `Your employer matches up to ${inputs.employerMatchPct}% of your salary. If you drop below that threshold, you permanently lose that money. Over ${inputs.retirementAge - inputs.currentAge} years, that lost match compounds significantly.`,
    },
    {
      primary: summary.loanRateVsReturn,
      title: summary.loanRateVsReturn
        ? `Your loan rate (${inputs.loanInterestRate}%) is lower than your expected investment return — the math favors contributing`
        : `Your loan rate (${inputs.loanInterestRate}%) is high — paying it down aggressively may beat market returns`,
      body: summary.loanRateVsReturn
        ? "On average, money invested in a diversified retirement account grows faster than the cost of carrying your loan. That gap favors keeping contributions up."
        : "When loan interest rates are high, paying down debt can be the safer, higher-return move. The certainty of eliminating 6%+ interest often beats uncertain market gains.",
    },
    {
      primary: false,
      title: `Path ${summary.recommendedPath === "A" ? "B" : "A"} clears your debt ${Math.abs(summary.yearsSooner)} years sooner — and that psychological relief is real`,
      body: "The numbers may favor one path, but debt-free living reduces stress and opens up flexibility. If carrying debt affects your quality of life, that's a legitimate factor.",
    },
    {
      primary: false,
      title: "This tool gives estimates, not guarantees",
      body: "Returns vary. Tax situations differ. These projections use standard assumptions — a financial advisor can personalize this further.",
    },
  ];

  return (
    <div>
      <StepPills current={2} />
      <div style={{ fontSize: 16, fontWeight: 500, marginBottom: ".35rem" }}>Here's what this means for you</div>
      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: "1.25rem" }}>A plain-language breakdown — no financial jargon</p>

      {insights.map((insight, i) => (
        <div key={i} style={{
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
          padding: ".85rem 0",
          borderBottom: i < insights.length - 1 ? "0.5px solid var(--color-border-tertiary)" : "none",
        }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: insight.primary ? "#378ADD" : "#888780",
            marginTop: 6,
            flexShrink: 0,
          }} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 3 }}>{insight.title}</div>
            <div style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{insight.body}</div>
          </div>
        </div>
      ))}

      <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: "1.25rem", marginTop: "1.25rem", display: "flex", gap: 10 }}>
        <button onClick={onBack} style={{ flex: 1, padding: 9, borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", fontSize: 13, color: "var(--color-text-secondary)", cursor: "pointer" }}>← Adjust my inputs</button>

        {/* [CALC] Wire this to your PDF export / print logic */}
        <button style={{ flex: 1, padding: 9, borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)", cursor: "pointer" }}>
          Download summary PDF →
        </button>
      </div>
    </div>
  );
}

// ─── Root component ───────────────────────────
export default function RetirementDebtTool() {
  const [screen, setScreen] = useState(0); // 0 = input, 1 = results, 2 = summary

  // [CALC] These are the default values shown on first load.
  // Adjust defaults to match your target user profile.
  const [inputs, setInputs] = useState({
    annualIncome: 72000,
    monthlyTakehome: 4800,
    contributionPct: 8,
    employerMatchPct: 4,
    retirementAge: 65,
    currentAge: 29,
    loanBalance: 38000,
    loanInterestRate: 6.5,
    monthlyLoanPayment: 430,
    riskTolerance: "moderate",
  });

  // Results are recalculated any time inputs change
  const results = useMemo(() => calculateScenarios(inputs), [inputs]);

  const screenStyle = {
    background: "var(--color-background-primary)",
    border: "0.5px solid var(--color-border-tertiary)",
    borderRadius: "var(--border-radius-lg)",
    padding: "1.5rem",
  };

  return (
    <div style={{ padding: "1rem 0", fontFamily: "var(--font-sans)" }}>
      <div style={screenStyle}>
        {screen === 0 && (
          <InputScreen
            inputs={inputs}
            setInputs={setInputs}
            onNext={() => setScreen(1)}
          />
        )}
        {screen === 1 && (
          <ResultsScreen
            results={results}
            inputs={inputs}
            onBack={() => setScreen(0)}
            onNext={() => setScreen(2)}
          />
        )}
        {screen === 2 && (
          <SummaryScreen
            results={results}
            inputs={inputs}
            onBack={() => setScreen(0)}
          />
        )}
      </div>
    </div>
  );
}
