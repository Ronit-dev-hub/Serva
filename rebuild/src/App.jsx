import React, { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  ChartNoAxesCombined,
  Landmark,
  SlidersHorizontal,
  BookOpen,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Leaf,
  Download,
  Upload,
  LogOut,
  Check,
  TriangleAlert,
  MoreHorizontal,
  Pencil,
  Trash2,
  RefreshCw,
} from "lucide-react";
import {
  Button,
  Field,
  Select,
  Empty,
  SectionHeading,
  Metric,
  ActivityTable,
  SearchBox,
  AddButton,
  TextLink,
  Modal,
  FormShell,
  ErrorMessage,
} from "./components.jsx";
import {
  TransactionForm,
  AccountForm,
  BudgetForm,
  HistoricalForm,
  Confirmation,
  Guide,
} from "./forms.jsx";
import {
  today,
  sum,
  money,
  label,
  periodSummary,
  budgets,
  holdings,
  debts,
  saveAccount,
  saveTransaction,
  saveHistorical,
  removeRecord,
  saveBudget,
  rollover,
  copyBudgets,
  nextMonth,
  CURRENCIES,
  uid,
} from "./domain/finance.js";
import { importSnapshot, exportText } from "./domain/import.js";
import {
  loadWorkspace,
  persistWorkspace,
  preserveBeforeImport,
  beforeImportCopy,
  recoverWorkspace,
} from "./data/storage.js";
import { demoState } from "./data/demo.js";
import {
  firebaseConfigured,
  emulatorEnabled,
  login,
  logout,
  readCloudSnapshot,
  saveEmulator,
} from "./data/firebase.js";
const nav = [
  ["overview", "Overview", LayoutDashboard],
  ["activity", "Activity", ArrowLeftRight],
  ["budgets", "Budgets", Wallet],
  ["accounts", "Accounts", Wallet],
  ["investments", "Investments", ChartNoAxesCombined],
  ["debts", "Debts", Landmark],
];
const dateLabel = (m) =>
  new Date(`${m}-01T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
function currentPage() {
  const page = location.hash.slice(1);
  return [...nav.map((item) => item[0]), "settings"].includes(page)
    ? page
    : "overview";
}
function App() {
  const [mode, setMode] = useState("personal"),
    [state, setState] = useState(null),
    [loadError, setLoadError] = useState(""),
    [page, setPage] = useState(currentPage),
    [month, setMonth] = useState(today().slice(0, 7)),
    [modal, setModal] = useState(null),
    [notice, setNotice] = useState(null),
    [undo, setUndo] = useState(null),
    [filter, setFilter] = useState(""),
    [typeFilter, setTypeFilter] = useState("All"),
    [accountFilter, setAccountFilter] = useState("All"),
    [closed, setClosed] = useState(false),
    [dateMode, setDateMode] = useState("Month"),
    [fromDate, setFromDate] = useState(""),
    [toDate, setToDate] = useState(""),
    [firebaseSession, setFirebaseSession] = useState(false),
    [saving, setSaving] = useState(false);
  const fileRef = useRef(null),
    currentRef = useRef(state);
  currentRef.current = state;
  useEffect(() => {
    if (mode === "emulator") return;
    try {
      setState(loadWorkspace(mode));
      setLoadError("");
    } catch {
      setLoadError(
        "This workspace could not be read. Its stored data has been preserved. Export the stored copy below or repair a backup before continuing.",
      );
      setState(null);
    }
  }, [mode]);
  useEffect(() => {
    const listener = () => setPage(currentPage());
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  const go = (p) => {
    location.hash = p;
    setPage(p);
    setFilter("");
  };
  async function commit(
    transform,
    message = "Saved. Your picture is up to date.",
    keepUndo = true,
  ) {
    if (saving) throw Error("A save is already in progress.");
    const prior = currentRef.current;
    if (!prior)
      throw Error(
        "Download your preserved stored copy before recovering this workspace.",
      );
    setSaving(true);
    try {
      const candidate =
        typeof transform === "function" ? transform(prior) : transform;
      const next =
        mode === "emulator"
          ? await saveEmulator(candidate, prior.revision)
          : persistWorkspace(mode, candidate, prior.revision || 0);
      currentRef.current = next;
      setState(next);
      if (keepUndo) setUndo(prior);
      else setUndo(null);
      setNotice({ message });
      return next;
    } finally {
      setSaving(false);
    }
  }
  async function attempt(action) {
    try {
      await action();
    } catch (e) {
      setNotice({ message: e.message, error: true });
    }
  }
  const openTransaction = (initial = {}) => {
    if (!state.accounts.length) {
      setNotice({
        message: "First, add an account with your current balance.",
      });
      setModal({ kind: "account" });
    } else setModal({ kind: "transaction", initial });
  };
  const askDelete = (collection, record) =>
    setModal({
      kind: "confirm",
      title: `Delete ${collection === "transactions" ? "this activity" : record.name || record.debtName || "this record"}?`,
      body:
        collection === "transactions"
          ? "The account movement will be reversed. Linked sales and repayments are protected."
          : "Linked financial activity is protected. Your other records will stay intact.",
      confirmLabel: "Delete record",
      danger: true,
      action: () =>
        commit(
          (s) => removeRecord(s, collection, record.id),
          "Record deleted. You can undo this change.",
        ),
    });
  const confirm = (title, body, action, confirmLabel = "Continue") =>
    setModal({ kind: "confirm", title, body, action, confirmLabel });
  const exportBackup = (raw) => {
    const blob = new Blob([raw || exportText(state)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `serva-${mode}-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  async function importFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024)
        throw Error("Choose a JSON backup smaller than 10 MB.");
      const imported = importSnapshot(JSON.parse(await file.text()));
      setModal({ kind: "import", imported });
    } catch (e) {
      setNotice({ message: e.message, error: true });
    }
  }
  async function enterDemo() {
    await logout();
    setFirebaseSession(false);
    setMode("demo");
    go("overview");
    try {
      let demo = loadWorkspace("demo");
      if (!demo.accounts.length)
        demo = persistWorkspace("demo", demoState(), demo.revision || 0);
      currentRef.current = demo;
      setState(demo);
    } catch (e) {
      setNotice({ message: e.message, error: true });
    }
  }
  const close = () => setModal(null);
  const currency = state?.profile.currency || "INR",
    f = (v) => money(v, currency),
    summary = state ? periodSummary(state, month) : null,
    allHoldings = state ? holdings(state) : [],
    allDebts = state ? debts(state) : [],
    budgetRows = state ? budgets(state, month) : [];
  const activeHoldings = allHoldings.filter((h) => !h.closed),
    activeDebts = allDebts.filter((d) => d.remaining > 0),
    cash = state ? sum(state.accounts, "balance") : 0,
    invested = sum(activeHoldings, "value"),
    owed = sum(activeDebts, "remaining");
  const sorted = state
    ? [...state.transactions].sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const displayRows = sorted.filter(
    (t) =>
      (dateMode === "All dates" ||
        (dateMode === "Custom" &&
          (!fromDate || t.date >= fromDate) &&
          (!toDate || t.date <= toDate)) ||
        (dateMode === "Month" && t.date.startsWith(month))) &&
      (typeFilter === "All" || t.type === typeFilter) &&
      (accountFilter === "All" ||
        [t.sourceAccount, t.source, t.destination, t.depositTo].includes(
          accountFilter,
        )) &&
      `${label(t)} ${t.category || ""} ${t.causeClass || ""} ${t.notes || ""}`
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const overBudget = budgetRows.filter(
    (b) => b.spent > b.budget && b.spent > 0,
  );
  return (
    <div className="app">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <a href="#overview" className="brand" onClick={() => go("overview")}>
          <span className="brand-mark">
            s<span>↗</span>
          </span>
          serva<span className="brand-dot">.</span>
        </a>
        <div className="sidebar-caption">A CLEARER PICTURE</div>
        <nav aria-label="Main navigation">
          {nav.map(([id, title, Icon]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-label={title}
              aria-current={page === id ? "page" : undefined}
              className={page === id ? "active" : ""}
              onClick={() => go(id)}
            >
              <Icon size={19} />
              <span>{title}</span>
              {id === "activity" && state?.transactions.length > 0 && (
                <small>{state.transactions.length}</small>
              )}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Leaf size={23} />
            <p>
              Little steps.
              <br />
              <strong>Lasting confidence.</strong>
            </p>
            <span>Your money deserves a little perspective.</span>
          </div>
          <button onClick={() => setModal({ kind: "guide" })}>
            <BookOpen size={18} />
            The Serva guide
            <ArrowUpRight size={15} />
          </button>
          <a
            href="#settings"
            className={page === "settings" ? "active" : ""}
            onClick={() => go("settings")}
          >
            <SlidersHorizontal size={18} />
            Settings & data
          </a>
          <div className="profile">
            <div className="avatar">
              {state?.profile.name?.[0]?.toUpperCase() || "Y"}
            </div>
            <div>
              <strong>{state?.profile.name || "Your workspace"}</strong>
              <span>
                {mode === "demo"
                  ? "Fictional demo"
                  : mode === "emulator"
                    ? "Firebase emulator"
                    : "Personal · on this device"}
              </span>
            </div>
            <span className="status-dot" />
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Your workspace <span>/</span>{" "}
            <strong>
              {nav.find((n) => n[0] === page)?.[1] || "Settings & data"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="saved">
              <span className="status-dot" />
              {saving
                ? "Saving…"
                : mode === "demo"
                  ? "Demo workspace"
                  : mode === "emulator"
                    ? "Emulator connected"
                    : "Saved on this device"}
            </span>
            <button
              className="help-button"
              aria-label="Open guide"
              onClick={() => setModal({ kind: "guide" })}
            >
              ?
            </button>
          </div>
        </header>
        {mode === "demo" && (
          <div className="demo-banner">
            <span>
              <strong>Take a look around.</strong> These are fictional numbers
              in a separate demo workspace.
            </span>
            <button
              onClick={() => {
                setMode("personal");
                setUndo(null);
                setNotice(null);
              }}
            >
              Back to my workspace <ArrowRight size={15} />
            </button>
          </div>
        )}
        <main id="main" tabIndex="-1">
          {loadError ? (
            <div>
              <ErrorMessage error={loadError} />
              <Button
                onClick={() =>
                  exportBackup(
                    localStorage.getItem(`serva.rebuild.v1.${mode}`) || "{}",
                  )
                }
              >
                Download stored copy
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileRef.current.click()}
              >
                Choose repaired backup
              </Button>
            </div>
          ) : !state ? (
            <div className="loading" role="status">
              Getting your picture ready…
            </div>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    {page === "overview"
                      ? "MONEY, IN PERSPECTIVE"
                      : page === "activity"
                        ? "EVERY MOVE, CONNECTED"
                        : page === "budgets"
                          ? "MAKE ROOM FOR WHAT MATTERS"
                          : page === "investments"
                            ? "A LITTLE TODAY, MORE TOMORROW"
                            : page === "accounts"
                              ? "WHERE YOUR MONEY LIVES"
                              : page === "debts"
                                ? "ONE STEP CLOSER"
                                : "YOUR WORKSPACE, YOUR WAY"}
                  </div>
                  <h1>
                    {page === "overview"
                      ? `A clearer picture${state.profile.name ? ", " + state.profile.name.split(" ")[0] : ""}.`
                      : page === "activity"
                        ? "Your money in motion."
                        : page === "budgets"
                          ? "Spend with intention."
                          : page === "investments"
                            ? "Your future, taking shape."
                            : page === "accounts"
                              ? "Every account, together."
                              : page === "debts"
                                ? "A lighter load ahead."
                                : "Make yourself at home."}
                  </h1>
                  <p>
                    {page === "overview"
                      ? "Everyday money. Long-term plans. All in one place."
                      : page === "activity"
                        ? "The full story behind your balances, one activity at a time."
                        : page === "budgets"
                          ? "A flexible plan for the life you’re living."
                          : page === "investments"
                            ? "What you own, what you’ve put in, and what comes back."
                            : page === "accounts"
                              ? "The places your money lives, and the balances behind them."
                              : page === "debts"
                                ? "Know what’s left. See how far you’ve come."
                                : "Personal details, connected services, and a safe home for your data."}
                  </p>
                </div>
                {page !== "settings" && (
                  <AddButton onClick={() => openTransaction()}>
                    Add activity
                  </AddButton>
                )}
              </div>
              {[
                "overview",
                "activity",
                "budgets",
                "investments",
                "debts",
              ].includes(page) && (
                <div className="period-toolbar">
                  <div className="month-switch">
                    <button
                      className="icon-button"
                      aria-label="Previous month"
                      onClick={() => {
                        const d = new Date(`${month}-01T12:00:00`);
                        d.setMonth(d.getMonth() - 1);
                        setMonth(
                          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
                        );
                      }}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <label>
                      <span className="sr-only">Select month</span>
                      <input
                        type="month"
                        value={month}
                        required
                        onChange={(e) => {
                          if (e.target.value) setMonth(e.target.value);
                        }}
                      />
                      <strong>{dateLabel(month)}</strong>
                    </label>
                    <button
                      className="icon-button"
                      aria-label="Next month"
                      onClick={() => setMonth(nextMonth(month))}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                  <span>
                    {page === "overview"
                      ? "Your monthly check-in"
                      : page === "activity"
                        ? `${displayRows.length} activities · ${dateMode === "Month" ? "this month" : dateMode.toLowerCase()}`
                        : page === "budgets"
                          ? "Limits and spending for this month"
                          : "Activity for this period"}
                  </span>
                </div>
              )}
              {page === "overview" && (
                <>
                  {!state.accounts.length && (
                    <div className="welcome-panel">
                      <div>
                        <span className="eyebrow">A FRESH START</span>
                        <h2>
                          Let’s put your money
                          <br />
                          in perspective.
                        </h2>
                        <p>
                          Start with your accounts. Bring your existing
                          investments and debts along. Then let the everyday
                          picture come together.
                        </p>
                        <div className="button-row">
                          <AddButton
                            onClick={() => setModal({ kind: "account" })}
                          >
                            Add your first account
                          </AddButton>
                          <Button variant="secondary" onClick={enterDemo}>
                            Explore a demo <ArrowUpRight size={16} />
                          </Button>
                        </div>
                      </div>
                      <div className="welcome-art" aria-hidden="true">
                        <div className="orbit one" />
                        <div className="orbit two" />
                        <div className="leaf-shape" />
                        <span>
                          room to
                          <br />
                          <em>grow.</em>
                        </span>
                        <div className="art-caption">
                          A little clarity goes a long way.
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="overview-top">
                    <section className="balance-panel">
                      <div className="panel-label">
                        <span className="tiny-icon">
                          <Wallet size={16} />
                        </span>
                        AVAILABLE ACROSS ACCOUNTS
                        <ArrowUpRight size={18} />
                      </div>
                      <div className="big-balance">{f(cash)}</div>
                      <p>Your recorded account balances, right now.</p>
                      <div className="balance-footer">
                        <span>
                          {state.accounts.length} tracked account
                          {state.accounts.length !== 1 ? "s" : ""}
                        </span>
                        <button onClick={() => go("accounts")}>
                          View accounts <ArrowRight size={17} />
                        </button>
                      </div>
                    </section>
                    <section className="monthly-flow">
                      <div className="flow-heading">
                        <h2>This month’s flow</h2>
                        <span>{dateLabel(month)}</span>
                      </div>
                      <div className="flow-pair">
                        <div>
                          <span>
                            <ArrowDownLeft size={15} />
                            Money in
                          </span>
                          <strong>{f(summary.income)}</strong>
                        </div>
                        <div>
                          <span>
                            <ArrowUpRight size={15} />
                            Money out
                          </span>
                          <strong>{f(summary.outflow)}</strong>
                        </div>
                      </div>
                      <div
                        className="flow-bars"
                        role="img"
                        aria-label={`Income ${f(summary.income)}; outflow ${f(summary.outflow)}`}
                      >
                        <div
                          style={{
                            width: `${summary.income || summary.outflow ? Math.max(2, (summary.income / Math.max(summary.income, summary.outflow)) * 100) : 0}%`,
                          }}
                        />
                        <div
                          style={{
                            width: `${summary.income || summary.outflow ? Math.max(2, (summary.outflow / Math.max(summary.income, summary.outflow)) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <div className="flow-bottom">
                        <span>
                          Net flow{" "}
                          <strong
                            className={
                              summary.net >= 0 ? "positive" : "attention-text"
                            }
                          >
                            {summary.net >= 0 ? "+" : ""}
                            {f(summary.net)}
                          </strong>
                        </span>
                        <small>
                          Transfers excluded · Borrowing {f(summary.borrowed)}
                        </small>
                      </div>
                    </section>
                  </div>
                  <div className="position-strip">
                    <Metric
                      label="Investments & money lent"
                      value={f(invested)}
                      detail="Acquisition cost + contractual receivables"
                    />
                    <Metric
                      label="Debts remaining"
                      value={f(owed)}
                      detail="Full-tenure estimate, less repayments"
                    />
                    <Metric
                      label="Your overall position"
                      value={f(cash + invested - owed)}
                      detail="Cash + investments − debts; not market net worth"
                    />
                  </div>
                  <div className="overview-columns">
                    <section className="surface">
                      <SectionHeading
                        title="Room in your budget"
                        description="Everyday spending, with a little intention."
                        action={
                          <TextLink onClick={() => go("budgets")}>
                            View budgets
                          </TextLink>
                        }
                      />
                      {budgetRows.length ? (
                        <div className="budget-preview">
                          {budgetRows.slice(0, 4).map((b, i) => (
                            <BudgetRow
                              key={b.id}
                              b={b}
                              f={f}
                              index={i}
                              onClick={() =>
                                setModal({ kind: "budget", initial: b })
                              }
                            />
                          ))}
                        </div>
                      ) : (
                        <Empty
                          title="A plan with breathing room"
                          action={
                            <Button
                              variant="secondary"
                              onClick={() => setModal({ kind: "budget" })}
                            >
                              Plan a category
                            </Button>
                          }
                        >
                          Give your regular spending a monthly limit.
                        </Empty>
                      )}
                    </section>
                    <section className="attention-panel">
                      <div className="attention-title">
                        <span className="tiny-icon">
                          <Leaf size={19} />
                        </span>
                        <span>THE LITTLE THINGS</span>
                      </div>
                      <h2>
                        {overBudget.length
                          ? `A small check-in
could help.`
                          : `A moment for
your future self.`}
                      </h2>
                      {overBudget.length ? (
                        <>
                          <p>
                            {overBudget[0].name} is {f(-overBudget[0].left)}{" "}
                            over this month’s plan. A good moment to adjust what
                            comes next.
                          </p>
                          <TextLink onClick={() => go("budgets")}>
                            Review your budget
                          </TextLink>
                        </>
                      ) : !activeHoldings.length ? (
                        <>
                          <p>
                            Already have investments? Bring them into the
                            picture without changing your account balances.
                          </p>
                          <TextLink
                            onClick={() =>
                              setModal({
                                kind: "historical",
                                assetKind: "asset",
                              })
                            }
                          >
                            Add existing investments
                          </TextLink>
                        </>
                      ) : (
                        <>
                          <p>
                            You have {activeHoldings.length} active holding
                            {activeHoldings.length !== 1 ? "s" : ""}. Check in
                            on what you’re building for tomorrow.
                          </p>
                          <TextLink onClick={() => go("investments")}>
                            See your investments
                          </TextLink>
                        </>
                      )}
                      <div className="attention-drawing" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <i />
                      </div>
                    </section>
                  </div>
                  <section className="surface recent">
                    <SectionHeading
                      title="The latest moves"
                      description="A little context behind the numbers."
                      action={
                        <TextLink onClick={() => go("activity")}>
                          All activity
                        </TextLink>
                      }
                    />
                    <ActivityTable
                      rows={sorted
                        .filter((t) => t.date.startsWith(month))
                        .slice(0, 5)}
                      state={state}
                      onEdit={(t) => openTransaction(t)}
                      compact
                    />
                  </section>
                  <div className="overview-columns">
                    <section className="surface">
                      <SectionHeading
                        title="Where this month went"
                        description="Actual outflows by purpose; transfers excluded."
                      />
                      <Breakdown
                        rows={[
                          ["Everyday spending", summary.spent],
                          ["Investments", summary.invested],
                          ["Debt repayments", summary.repaid],
                        ]}
                        f={f}
                      />
                    </section>
                    <section className="surface">
                      <SectionHeading
                        title="What came back"
                        description="Actual inflows; borrowed money shown separately."
                      />
                      <Breakdown
                        rows={[
                          ["Salary & work", summary.earned],
                          ["Dividends & rent", summary.dividends],
                          ["Investment receipts", summary.redeemed],
                          ["Borrowed funds", summary.borrowed],
                        ]}
                        f={f}
                      />
                    </section>
                  </div>
                </>
              )}
              {page === "activity" && (
                <section className="surface">
                  <div className="activity-toolbar">
                    <SearchBox value={filter} onChange={setFilter} />
                    <Select
                      label="Type"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      options={["All", "Income", "Expense", "Transfer"]}
                    />
                    <Select
                      label="Account"
                      value={accountFilter}
                      onChange={(e) => setAccountFilter(e.target.value)}
                      options={[
                        { value: "All", label: "All accounts" },
                        ...state.accounts.map((a) => ({
                          value: a.id,
                          label: a.name,
                        })),
                      ]}
                    />
                  </div>
                  <div className="activity-date-filters">
                    <Select
                      label="Period"
                      value={dateMode}
                      onChange={(e) => setDateMode(e.target.value)}
                      options={["Month", "All dates", "Custom"]}
                    />
                    {dateMode === "Custom" && (
                      <>
                        <Field
                          label="From date"
                          type="date"
                          value={fromDate}
                          max={toDate || undefined}
                          onChange={(e) => setFromDate(e.target.value)}
                        />
                        <Field
                          label="To date"
                          type="date"
                          value={toDate}
                          min={fromDate || undefined}
                          onChange={(e) => setToDate(e.target.value)}
                        />
                      </>
                    )}
                    <span>
                      Received{" "}
                      {f(sum(displayRows.filter((t) => t.type === "Income")))} ·
                      Paid{" "}
                      {f(sum(displayRows.filter((t) => t.type === "Expense")))}
                    </span>
                  </div>
                  <ActivityTable
                    rows={displayRows}
                    state={state}
                    onEdit={(t) => openTransaction(t)}
                    onDelete={(t) => askDelete("transactions", t)}
                  />
                  <div className="table-footer">
                    {displayRows.length} activities ·{" "}
                    {dateMode === "Month"
                      ? dateLabel(month)
                      : dateMode === "All dates"
                        ? "All recorded dates"
                        : `${fromDate || "First record"} to ${toDate || "Latest record"}`}{" "}
                    <span>
                      Income{" "}
                      {f(
                        sum(
                          displayRows.filter(
                            (t) =>
                              t.type === "Income" && t.causeClass !== "Debt",
                          ),
                        ),
                      )}{" "}
                      · Out{" "}
                      {f(sum(displayRows.filter((t) => t.type === "Expense")))}
                    </span>
                  </div>
                </section>
              )}
              {page === "accounts" && (
                <>
                  <div className="page-actions">
                    <span>Current cash · {f(cash)}</span>
                    <AddButton onClick={() => setModal({ kind: "account" })}>
                      Add account
                    </AddButton>
                  </div>
                  <div className="account-grid">
                    {state.accounts.map((a, i) => (
                      <section
                        className={`account-panel account-${i % 3}`}
                        key={a.id}
                      >
                        <div className="account-head">
                          <span className="account-symbol">
                            <Landmark size={22} />
                          </span>
                          <div className="row-actions">
                            <button
                              className="icon-button"
                              aria-label={`Edit ${a.name}`}
                              onClick={() =>
                                setModal({ kind: "account", initial: a })
                              }
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              className="icon-button"
                              aria-label={`Delete ${a.name}`}
                              onClick={() => askDelete("accounts", a)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                        <span className="eyebrow">{a.type}</span>
                        <h2>{a.name}</h2>
                        <strong className="account-balance">
                          {f(a.balance)}
                        </strong>
                        {a.notes && <p>{a.notes}</p>}
                        <button
                          className="account-link"
                          onClick={() => {
                            go("activity");
                            setAccountFilter(a.id);
                            setTypeFilter("All");
                            setDateMode("All dates");
                          }}
                        >
                          View activity <ArrowRight size={17} />
                        </button>
                      </section>
                    ))}
                  </div>
                  {!state.accounts.length && (
                    <Empty
                      title="Where does your money live?"
                      action={
                        <AddButton
                          onClick={() => setModal({ kind: "account" })}
                        >
                          Add account
                        </AddButton>
                      }
                    >
                      Add a bank account, cash, trading account, or wallet.
                    </Empty>
                  )}
                </>
              )}
              {page === "budgets" && (
                <>
                  <div className="position-strip">
                    <Metric
                      label="Planned this month"
                      value={f(sum(budgetRows, "budget"))}
                      detail={`${budgetRows.length} spending categories`}
                    />
                    <Metric
                      label="Spent against this plan"
                      value={f(sum(budgetRows, "spent"))}
                      detail="Everyday spending in budgeted categories"
                    />
                    <Metric
                      label="Room remaining"
                      value={f(sum(budgetRows, "left"))}
                      detail="Negative amounts show overspending"
                    />
                  </div>
                  <div className="page-actions">
                    <div>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          confirm(
                            `Copy to ${dateLabel(nextMonth(month))}?`,
                            "This replaces next month’s category limits with this month’s limits. You can undo the change.",
                            () =>
                              commit(
                                (s) => copyBudgets(s, month),
                                "Limits copied to next month.",
                              ),
                            "Copy limits",
                          )
                        }
                        disabled={!budgetRows.length}
                      >
                        <RefreshCw size={16} />
                        Copy to next month
                      </Button>
                    </div>
                    <AddButton onClick={() => setModal({ kind: "budget" })}>
                      Add category budget
                    </AddButton>
                  </div>
                  <section className="surface">
                    {budgetRows.length ? (
                      budgetRows.map((b, i) => (
                        <div className="budget-full" key={b.id}>
                          <BudgetRow
                            b={b}
                            f={f}
                            index={i}
                            onClick={() =>
                              setModal({ kind: "budget", initial: b })
                            }
                          />
                          <div className="budget-tools">
                            <span>
                              Planned {f(b.budget)} · Spent {f(b.spent)}
                            </span>
                            <div>
                              <Button
                                variant="quiet"
                                onClick={() =>
                                  confirm(
                                    "Carry the difference forward?",
                                    `Add ${f(b.left)} to ${dateLabel(nextMonth(month))}. Overspending reduces next month’s limit. Each month can be rolled over once.`,
                                    () =>
                                      commit(
                                        (s) => rollover(s, b.id, month),
                                        "Difference carried to next month.",
                                      ),
                                    "Roll over",
                                  )
                                }
                              >
                                Roll over <ArrowRight size={14} />
                              </Button>
                              <button
                                className="icon-button"
                                aria-label={`Delete ${b.name} budget`}
                                onClick={() => askDelete("budgetCategories", b)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <Empty
                        title="A plan that fits your life"
                        action={
                          <AddButton
                            onClick={() => setModal({ kind: "budget" })}
                          >
                            Plan your first category
                          </AddButton>
                        }
                      >
                        Start with one regular spending category. You can adjust
                        it any time.
                      </Empty>
                    )}
                  </section>
                  <p className="footnote">
                    Unbudgeted spending this month:{" "}
                    {f(summary.spent - sum(budgetRows, "spent"))}. Budgets track
                    goods and services, not investments or debt repayments.
                  </p>
                </>
              )}
              {page === "investments" && (
                <>
                  <div className="position-strip">
                    <Metric
                      label="Total held & receivable"
                      value={f(invested)}
                      detail="Acquisition cost + contractual receivables"
                    />
                    <Metric
                      label="Invested this month"
                      value={f(summary.invested)}
                      detail={dateLabel(month)}
                    />
                    <Metric
                      label="Received this month"
                      value={f(summary.redeemed + summary.dividends)}
                      detail="Sales, loan receipts, dividends and rent"
                    />
                  </div>
                  <div className="page-actions">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={closed}
                        onChange={(e) => setClosed(e.target.checked)}
                      />
                      Include closed holdings
                    </label>
                    <div className="button-row">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setModal({ kind: "historical", assetKind: "asset" })
                        }
                      >
                        <Plus size={16} />
                        Add existing
                      </Button>
                      <AddButton
                        onClick={() =>
                          openTransaction({
                            type: "Expense",
                            causeClass: "Investment",
                          })
                        }
                      >
                        Record investment
                      </AddButton>
                    </div>
                  </div>
                  <section className="surface">
                    <SectionHeading
                      title="What you’re building"
                      description="Cost basis, not market value. Money lent includes full-term simple interest."
                    />
                    {allHoldings.filter((h) => closed || !h.closed).length ? (
                      <div className="holding-list">
                        {allHoldings
                          .filter((h) => closed || !h.closed)
                          .map((h) => (
                            <button
                              className="holding-row"
                              key={h.key}
                              onClick={() =>
                                setModal({ kind: "holding", holding: h })
                              }
                            >
                              <div
                                className={`holding-symbol ${h.category === "Debt" ? "amber" : ""}`}
                              >
                                {h.category === "Stocks" ? (
                                  <ChartNoAxesCombined />
                                ) : h.category === "Real Estate" ? (
                                  <Landmark />
                                ) : h.category === "Debt" ? (
                                  <ArrowUpRight />
                                ) : (
                                  <Leaf />
                                )}
                              </div>
                              <div>
                                <strong>{h.name}</strong>
                                <small>
                                  {h.category === "Debt"
                                    ? "Money lent"
                                    : h.category}{" "}
                                  ·{" "}
                                  {h.closed
                                    ? "Closed"
                                    : h.category === "Debt"
                                      ? `${f(h.received)} received`
                                      : h.category === "Real Estate"
                                        ? "Acquisition cost"
                                        : `${h.quantity} units · ${f(h.average)} avg.`}
                                </small>
                              </div>
                              <div className="holding-value">
                                <strong>{f(h.closed ? 0 : h.value)}</strong>
                                <small>
                                  {h.category === "Debt"
                                    ? "Still to receive"
                                    : "Remaining cost"}
                                </small>
                              </div>
                              <ChevronRight size={18} />
                            </button>
                          ))}
                      </div>
                    ) : (
                      <Empty
                        title="Tomorrow starts with today"
                        action={
                          <Button
                            variant="secondary"
                            onClick={() =>
                              setModal({
                                kind: "historical",
                                assetKind: "asset",
                              })
                            }
                          >
                            Bring existing investments
                          </Button>
                        }
                      >
                        Stocks, business equity, property, and money you’ve
                        lent.
                      </Empty>
                    )}
                  </section>
                  {activeHoldings.length > 0 && (
                    <section className="surface">
                      <SectionHeading
                        title="How your holdings are spread"
                        description="By acquisition cost and contractual loan receivables."
                      />
                      <Breakdown
                        rows={["Stocks", "Business", "Real Estate", "Debt"].map(
                          (c) => [
                            c === "Debt" ? "Money lent" : c,
                            sum(
                              activeHoldings.filter((h) => h.category === c),
                              "value",
                            ),
                          ],
                        )}
                        f={f}
                      />
                    </section>
                  )}
                </>
              )}
              {page === "debts" && (
                <>
                  <div className="position-strip">
                    <Metric
                      label="Still to repay"
                      value={f(owed)}
                      detail="Full-tenure contractual estimate"
                    />
                    <Metric
                      label="Repaid this month"
                      value={f(summary.repaid)}
                      detail={dateLabel(month)}
                    />
                    <Metric
                      label="Regular monthly EMI"
                      value={f(
                        sum(
                          activeDebts.filter((d) => d.emiType),
                          "emi",
                        ),
                      )}
                      detail="Scheduled amount; not a due-date forecast"
                    />
                  </div>
                  <div className="page-actions">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={closed}
                        onChange={(e) => setClosed(e.target.checked)}
                      />
                      Include repaid debts
                    </label>
                    <div className="button-row">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setModal({ kind: "historical", assetKind: "debt" })
                        }
                      >
                        <Plus size={16} />
                        Add existing debt
                      </Button>
                      <AddButton
                        onClick={() =>
                          openTransaction({
                            type: "Income",
                            causeClass: "Debt",
                          })
                        }
                      >
                        Record borrowing
                      </AddButton>
                    </div>
                  </div>
                  <section className="surface">
                    <SectionHeading
                      title="A little less to carry"
                      description="Principal plus full-tenure interest, less all recorded repayments."
                    />
                    {allDebts.filter((d) => closed || d.remaining > 0)
                      .length ? (
                      <div className="debt-list">
                        {allDebts
                          .filter((d) => closed || d.remaining > 0)
                          .map((d) => (
                            <div className="debt-row" key={d.debtName}>
                              <div className="debt-main">
                                <div>
                                  <span className="pill">
                                    {d.debtCategory === "Friendly"
                                      ? "Interest-free"
                                      : d.emiType
                                        ? "Annual compound · EMI"
                                        : "Simple interest"}
                                  </span>
                                  <h3>{d.debtName}</h3>
                                  <p>
                                    {f(d.repaid)} repaid of {f(d.total)}{" "}
                                    estimated total
                                  </p>
                                </div>
                                <div className="right">
                                  <strong className="debt-amount">
                                    {f(d.remaining)}
                                  </strong>
                                  <small className="block">remaining</small>
                                </div>
                              </div>
                              <div className="progress-track">
                                <span
                                  style={{
                                    width: `${Math.min(100, d.total ? (d.repaid / d.total) * 100 : 0)}%`,
                                  }}
                                />
                              </div>
                              <div className="debt-footer">
                                <span>
                                  {d.debtCategory === "Friendly"
                                    ? "At your pace"
                                    : `${d.interest}% yearly · ${d.tenure} years${d.emiType ? " · EMI " + f(d.emi) : ""}`}
                                </span>
                                <div className="button-row">
                                  {d.history && (
                                    <button
                                      className="icon-button"
                                      aria-label={`Edit ${d.debtName}`}
                                      onClick={() =>
                                        setModal({
                                          kind: "historical",
                                          assetKind: "debt",
                                          initial: d,
                                        })
                                      }
                                    >
                                      <Pencil size={16} />
                                    </button>
                                  )}
                                  <Button
                                    variant="secondary"
                                    disabled={d.remaining <= 0}
                                    onClick={() =>
                                      openTransaction({
                                        type: "Expense",
                                        causeClass: "Debt Repayment",
                                        debtName: d.debtName,
                                        amount: d.emiType
                                          ? Math.min(
                                              Number(d.emi),
                                              Math.round(d.remaining * 100) /
                                                100,
                                            )
                                          : "",
                                      })
                                    }
                                  >
                                    Record repayment <ArrowRight size={15} />
                                  </Button>
                                  <button
                                    className="icon-button"
                                    aria-label={`View ${d.debtName} history`}
                                    onClick={() =>
                                      setModal({ kind: "debt-detail", debt: d })
                                    }
                                  >
                                    <MoreHorizontal size={18} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <Empty
                        title="A little breathing room"
                        action={
                          <Button
                            variant="secondary"
                            onClick={() =>
                              setModal({
                                kind: "historical",
                                assetKind: "debt",
                              })
                            }
                          >
                            Add an existing debt
                          </Button>
                        }
                      >
                        No outstanding debts recorded. Add any you’re already
                        repaying for a fuller picture.
                      </Empty>
                    )}
                  </section>
                  <p className="footnote">
                    These are full-tenure estimates, not accrued interest or
                    today’s payoff quote. EMI debts use annual compounding, as
                    selected for this rebuild.
                  </p>
                </>
              )}
              {page === "settings" && (
                <div className="settings-grid">
                  <section className="surface">
                    <SectionHeading
                      title="Your details"
                      description="A familiar name. A consistent currency."
                    />
                    <FormShell
                      onClose={() => go("overview")}
                      submitLabel="Save profile"
                      onSubmit={async (fd) => {
                        await commit(
                          (s) => ({
                            ...s,
                            profile: {
                              ...s.profile,
                              ...Object.fromEntries(fd),
                            },
                          }),
                          "Profile updated.",
                        );
                      }}
                    >
                      <Field
                        label="Your name"
                        name="name"
                        defaultValue={state.profile.name}
                        maxLength="80"
                      />
                      <Field
                        label="Contact email (optional)"
                        name="email"
                        type="email"
                        defaultValue={state.profile.email}
                        hint="A profile detail; changing it does not change Firebase sign-in."
                      />
                      <Select
                        label="Display currency"
                        name="currency"
                        defaultValue={currency}
                        options={CURRENCIES}
                      />
                      <p className="form-note">
                        Currency changes labels only. Serva does not convert
                        amounts or mix currencies.
                      </p>
                    </FormShell>
                  </section>
                  <section className="surface">
                    <SectionHeading
                      title="Your data, in your hands"
                      description={
                        mode === "emulator"
                          ? "Saved in your isolated Firebase emulator."
                          : "Saved in this browser on this device."
                      }
                    />
                    <div className="settings-body">
                      <p>
                        Local workspaces are not encrypted and do not sync
                        between devices. Keep a backup before clearing browser
                        data.
                      </p>
                      <div className="button-row">
                        <Button
                          variant="secondary"
                          onClick={() =>
                            exportBackup(
                              state
                                ? undefined
                                : localStorage.getItem(
                                    `serva.rebuild.v1.${mode}`,
                                  ) || "{}",
                            )
                          }
                        >
                          <Download size={17} />
                          Export backup
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => fileRef.current.click()}
                        >
                          <Upload size={17} />
                          Import JSON
                        </Button>
                      </div>
                      <hr />
                      {mode !== "emulator" && beforeImportCopy(mode) && (
                        <p>
                          <Button
                            variant="secondary"
                            onClick={() => exportBackup(beforeImportCopy(mode))}
                          >
                            <Download size={16} />
                            Download copy from before import
                          </Button>
                        </p>
                      )}
                      <h3>Explore without changing your numbers</h3>
                      <p>
                        Try a fictional workspace. Your personal data stays
                        separate.
                      </p>
                      <Button variant="secondary" onClick={enterDemo}>
                        Open demo <ArrowUpRight size={16} />
                      </Button>
                    </div>
                  </section>
                  <section className="surface">
                    <SectionHeading
                      title="Spending categories"
                      description="These names help keep your activity consistent."
                    />
                    <div className="settings-body">
                      <form
                        className="inline-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.currentTarget,
                            name = new FormData(form).get("name").trim();
                          if (!name) return;
                          attempt(async () => {
                            if (state.categories.some((c) => c.name === name))
                              throw Error("This category already exists.");
                            await commit(
                              (s) => ({
                                ...s,
                                categories: [
                                  ...s.categories,
                                  { id: uid(), name },
                                ],
                              }),
                              "Category added.",
                            );
                            form.reset();
                          });
                        }}
                      >
                        <Field label="New category" name="name" required />
                        <Button type="submit">
                          <Plus size={16} />
                          Add
                        </Button>
                      </form>
                      <div className="category-tags">
                        {state.categories.map((c) => (
                          <span key={c.id}>
                            {c.name}
                            <button
                              aria-label={`Remove ${c.name} category`}
                              onClick={() => askDelete("categories", c)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <p className="form-note">
                        Removing a suggestion preserves transactions and budget
                        categories.
                      </p>
                    </div>
                  </section>
                  <section className="surface">
                    <SectionHeading
                      title="Firebase connection"
                      description={
                        emulatorEnabled
                          ? "Isolated Auth + Firestore emulator configured."
                          : "Read-only import from your original Serva account."
                      }
                    />
                    <div className="settings-body">
                      <p>
                        {firebaseConfigured
                          ? emulatorEnabled
                            ? "Sign in or create an emulator account. Its workspace is separate from the original app."
                            : "Sign in to preview a copy of your original data. This app never writes to the original collections."
                          : "Optional: configure Firebase in rebuild/.env to enable authenticated import or an isolated emulator workspace. Local mode is ready to use."}
                      </p>
                      {firebaseSession ? (
                        <div className="button-row">
                          <Button
                            variant="secondary"
                            onClick={() =>
                              attempt(async () => {
                                await logout();
                                setFirebaseSession(false);
                                if (mode === "emulator") setMode("personal");
                                setNotice({ message: "Signed out." });
                              })
                            }
                          >
                            <LogOut size={16} />
                            Sign out
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="secondary"
                          disabled={!firebaseConfigured}
                          onClick={() => setModal({ kind: "firebase" })}
                        >
                          Connect{" "}
                          {emulatorEnabled ? "emulator" : "read-only account"}{" "}
                          <ArrowUpRight size={16} />
                        </Button>
                      )}
                      <p className="form-note">
                        Setup and security rules: rebuild/README.md. No
                        production connection is made automatically.
                      </p>
                    </div>
                  </section>
                  <section className="surface">
                    <SectionHeading title="Made for a clearer picture" />
                    <div className="settings-body">
                      <p>
                        Serva connects accounts, cash flow, investments, and
                        debts. Numbers are based on the records you add, not
                        live bank balances or market prices.
                      </p>
                      <Button
                        variant="secondary"
                        onClick={() => setModal({ kind: "guide" })}
                      >
                        <BookOpen size={16} />
                        Read the guide
                      </Button>
                      <p>
                        <a
                          href="https://github.com/Ronit-dev-hub/Serva/issues/new"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Share feedback on GitHub ↗
                        </a>
                      </p>
                    </div>
                  </section>
                </div>
              )}
              <footer className="page-footer">
                <span className="footer-brand">serva.</span>
                <span>A little clarity goes a long way.</span>
                <span>
                  {mode === "demo" ? "Fictional demo · " : ""}Amounts in{" "}
                  {currency}
                </span>
              </footer>
            </>
          )}
        </main>
      </div>
      <input
        ref={fileRef}
        type="file"
        hidden
        accept="application/json,.json"
        className="sr-only"
        aria-label="Import Serva backup"
        onChange={importFile}
      />
      {notice && (
        <div
          className={`toast ${notice.error ? "toast-error" : ""}`}
          role={notice.error ? "alert" : "status"}
        >
          {notice.error ? <TriangleAlert size={18} /> : <Check size={18} />}
          <span>{notice.message}</span>
          {undo && !notice.error && (
            <button
              onClick={() =>
                attempt(() =>
                  commit(
                    { ...undo, revision: state.revision },
                    "Change undone.",
                    false,
                  ),
                )
              }
            >
              Undo
            </button>
          )}
          <button
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      {modal?.kind === "transaction" && (
        <TransactionForm
          state={state}
          initial={modal.initial}
          onClose={close}
          onSave={(t) =>
            commit(
              (s) => saveTransaction(s, t),
              "Activity saved. Your balances are up to date.",
            )
          }
        />
      )}
      {modal?.kind === "account" && (
        <AccountForm
          initial={modal.initial}
          onClose={close}
          onSave={(a) => commit((s) => saveAccount(s, a), "Account saved.")}
        />
      )}
      {modal?.kind === "budget" && (
        <BudgetForm
          month={month}
          initial={modal.initial}
          onClose={close}
          onSave={(b) =>
            commit((s) => saveBudget(s, b, month), "Monthly plan saved.")
          }
        />
      )}
      {modal?.kind === "historical" && (
        <HistoricalForm
          kind={modal.assetKind}
          initial={modal.initial}
          onClose={close}
          onSave={(a) =>
            commit(
              (s) => saveHistorical(s, a),
              "Opening record saved. Cash balances are unchanged.",
            )
          }
        />
      )}
      {modal?.kind === "confirm" && (
        <Confirmation
          title={modal.title}
          onClose={close}
          onConfirm={modal.action}
          confirmLabel={modal.confirmLabel}
          danger={modal.danger}
        >
          <p>{modal.body}</p>
        </Confirmation>
      )}
      {modal?.kind === "guide" && <Guide onClose={close} />}
      {modal?.kind === "import" && (
        <Confirmation
          title="Preview your import"
          onClose={close}
          confirmLabel="Import into this workspace"
          onConfirm={async () => {
            if (mode !== "emulator") preserveBeforeImport(mode);
            if (!state) {
              const recovered = recoverWorkspace(mode, modal.imported);
              setState(recovered);
              currentRef.current = recovered;
              setLoadError("");
              setNotice({
                message:
                  "Workspace recovered. A copy from before import is available in Settings.",
              });
            } else
              await commit(
                { ...modal.imported, revision: state.revision },
                "Backup imported. Previous workspace is available with Undo.",
              );
          }}
        >
          <p>
            This replaces the <strong>{mode}</strong> workspace. The original
            app’s data is never modified. Existing account balances are
            preserved as snapshots.
          </p>
          <div className="import-counts">
            {[
              "accounts",
              "transactions",
              "historicalAssets",
              "categories",
              "budgetCategories",
            ].map((k) => (
              <div key={k}>
                <strong>{modal.imported[k].length}</strong>
                <span>
                  {
                    {
                      historicalAssets: "Opening records",
                      budgetCategories: "Budgets",
                      accounts: "Accounts",
                      transactions: "Activities",
                      categories: "Categories",
                    }[k]
                  }
                </span>
              </div>
            ))}
          </div>
          <p>
            EMI debt estimates use annual compound interest consistently.
            Historical lending includes prior receipts. See the guide for the
            basis of these numbers.
          </p>
          <p>
            Export your current workspace first for a durable backup. Undo
            remains available until the next change.
          </p>
          <Button
            variant="secondary"
            onClick={() =>
              exportBackup(
                state
                  ? undefined
                  : localStorage.getItem(`serva.rebuild.v1.${mode}`) || "{}",
              )
            }
          >
            <Download size={16} />
            Back up current workspace
          </Button>
        </Confirmation>
      )}
      {modal?.kind === "firebase" && (
        <Modal
          title={
            emulatorEnabled ? "Your emulator workspace" : "Copy your Serva data"
          }
          subtitle={
            emulatorEnabled
              ? "An isolated account, separate from production."
              : "Authenticated read-only access. Nothing is written to your original account."
          }
          onClose={close}
        >
          <FormShell
            onClose={close}
            submitLabel={
              emulatorEnabled ? "Open workspace" : "Sign in & preview"
            }
            onSubmit={async (fd) => {
              await login(
                fd.get("email"),
                fd.get("password"),
                fd.get("signup") === "on",
              );
              try {
                const result = await readCloudSnapshot();
                setFirebaseSession(true);
                if (emulatorEnabled) {
                  setMode("emulator");
                  setState(result);
                  currentRef.current = result;
                  setNotice({ message: "Connected to isolated emulator." });
                  close();
                } else setModal({ kind: "import", imported: result });
              } catch (e) {
                await logout();
                throw e;
              }
            }}
          >
            <Field
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
            />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength="6"
            />
            {emulatorEnabled && (
              <label className="check">
                <input type="checkbox" name="signup" />
                Create a new emulator account
              </label>
            )}
          </FormShell>
        </Modal>
      )}
      {modal?.kind === "holding" && (
        <HoldingDetail
          holding={modal.holding}
          state={state}
          f={f}
          onClose={close}
          editHistorical={(a) =>
            setModal({ kind: "historical", assetKind: "asset", initial: a })
          }
          deleteHistorical={(a) => askDelete("historicalAssets", a)}
          onEdit={openTransaction}
          onDelete={(t) => askDelete("transactions", t)}
          onAction={openTransaction}
        />
      )}
      {modal?.kind === "debt-detail" && (
        <Modal title={modal.debt.debtName} onClose={close}>
          <div className="detail-body">
            <p>
              Principal {f(modal.debt.amount)} · Repaid {f(modal.debt.repaid)} ·
              Remaining {f(modal.debt.remaining)}
            </p>
            {modal.debt.history && (
              <div className="button-row">
                <Button
                  variant="secondary"
                  onClick={() =>
                    setModal({
                      kind: "historical",
                      assetKind: "debt",
                      initial: modal.debt,
                    })
                  }
                >
                  Edit opening record
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => askDelete("historicalAssets", modal.debt)}
                >
                  Delete opening record
                </Button>
              </div>
            )}
            <ActivityTable
              rows={sorted.filter((t) => t.debtName === modal.debt.debtName)}
              state={state}
              onEdit={openTransaction}
              onDelete={(t) => askDelete("transactions", t)}
              compact
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
function BudgetRow({ b, f, index, onClick }) {
  const pct =
    b.budget > 0
      ? Math.min(100, (b.spent / b.budget) * 100)
      : b.spent > 0
        ? 100
        : 0;
  return (
    <button className="budget-row" onClick={onClick}>
      <div className="budget-row-top">
        <div>
          <span className={`category-dot dot-${index % 4}`} />
          <strong>{b.name}</strong>
        </div>
        <span className={b.left < 0 ? "attention-text" : ""}>
          {f(Math.abs(b.left))}
          <small>{b.left < 0 ? " over" : " left"}</small>
        </span>
      </div>
      <div className={`progress-track ${b.left < 0 ? "over" : ""}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="budget-row-bottom">
        <span>{f(b.spent)} spent</span>
        <span>of {f(b.budget)}</span>
      </div>
    </button>
  );
}
function Breakdown({ rows, f }) {
  const total = rows.reduce((s, r) => s + r[1], 0);
  return (
    <div className="breakdown">
      {rows.map(([name, value], i) => (
        <div key={name}>
          <div>
            <span>
              <i className={`category-dot dot-${i % 4}`} />
              {name}
            </span>
            <strong>{f(value)}</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
          </div>
        </div>
      ))}
      {!total && <p className="form-note">No activity for this period yet.</p>}
    </div>
  );
}
function HoldingDetail({
  holding: h,
  state,
  f,
  onClose,
  onEdit,
  onDelete,
  onAction,
  editHistorical,
  deleteHistorical,
}) {
  const rows = state.transactions.filter(
    (t) =>
      (t.investmentCategory === h.category &&
        (h.category === "Debt"
          ? t.id === h.id || t.debtIdentifier === h.id
          : assetNameFor(t) === h.name)) ||
      (t.causeClass === "Dividend" &&
        (t.asset === h.name || t.property === h.name)),
  );
  const opening = state.historicalAssets.filter(
    (a) =>
      a.type !== "debt" &&
      a.category === h.category &&
      (h.category === "Debt" ? a.id === h.id : assetNameFor(a) === h.name),
  );
  return (
    <Modal
      title={h.name}
      subtitle={`${h.category === "Debt" ? "Money lent" : h.category} · ${h.closed ? "Closed" : "Active"}`}
      onClose={onClose}
    >
      <div className="detail-body">
        <div className="detail-highlight">
          <span>
            {h.category === "Debt"
              ? "Still to receive"
              : "Remaining acquisition cost"}
          </span>
          <strong>{f(h.closed ? 0 : h.value)}</strong>
          <p>
            {["Stocks", "Business"].includes(h.category)
              ? `${h.quantity} units · Average acquisition cost ${f(h.average)}`
              : h.category === "Debt"
                ? `${f(h.received)} received of ${f(h.total)} total receivable`
                : h.address || "Property held at acquisition cost"}
          </p>
        </div>
        {!h.closed && (
          <Button
            onClick={() =>
              onAction({
                type: "Income",
                causeClass: "Investment Redemption",
                investmentCategory: h.category,
                ...(h.category === "Debt"
                  ? { debtIdentifier: h.id }
                  : h.category === "Stocks"
                    ? { stockName: h.name }
                    : h.category === "Business"
                      ? { businessName: h.name }
                      : { property: h.name }),
              })
            }
          >
            {h.category === "Debt" ? "Record receipt" : "Record sale"}
            <ArrowRight size={16} />
          </Button>
        )}
        {opening.map((a) => (
          <div key={a.id} className="opening-row">
            <div>
              <strong>
                Opening record · {a.originalDate || "Date not recorded"}
              </strong>
              <small>{f(a.amount || a.value)} acquisition / principal</small>
            </div>
            <button
              className="icon-button"
              aria-label="Edit opening record"
              onClick={() => editHistorical(a)}
            >
              <Pencil size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="Delete opening record"
              onClick={() => deleteHistorical(a)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <h3>Related activity</h3>
        <ActivityTable
          rows={[...rows].sort((a, b) => b.date.localeCompare(a.date))}
          state={state}
          onEdit={onEdit}
          onDelete={onDelete}
          compact
        />
      </div>
    </Modal>
  );
}
function assetNameFor(t) {
  return (
    t.stockName ||
    t.businessName ||
    t.propertyName ||
    t.property ||
    t.debtName ||
    "Unnamed asset"
  );
}
export default App;
