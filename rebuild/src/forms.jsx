import React, { useState } from "react";
import { Field, Select, FormShell, Modal, Button } from "./components.jsx";
import {
  CAUSES,
  ASSET_TYPES,
  ACCOUNT_TYPES,
  holdings,
  debts,
  today,
  assetName,
  money,
} from "./domain/finance.js";
const opts = (values, first = "Choose…") => [
  { value: "", label: first },
  ...values,
];
function DebtFields({ data, change, lending = false }) {
  return (
    <>
      <Field
        label={lending ? "Loan name" : "Debt name"}
        name="debtName"
        required
        defaultValue={data.debtName}
      />
      <Field
        label={lending ? "Borrower" : "Lender"}
        name={lending ? "borrowerName" : "lender"}
        defaultValue={data.borrowerName || data.lender}
      />
      <Select
        label="Interest arrangement"
        name="debtCategory"
        value={data.debtCategory || "Friendly"}
        onChange={(e) => change({ ...data, debtCategory: e.target.value })}
        options={[
          { value: "Friendly", label: "Interest-free · friendly" },
          { value: "Non-friendly", label: "Interest-bearing" },
        ]}
      />
      {data.debtCategory === "Non-friendly" && (
        <>
          <div className="form-grid">
            <Field
              label="Annual interest (%)"
              name="interest"
              type="number"
              min="0"
              max="1000"
              step="any"
              required
              defaultValue={data.interest ?? data.interestRate}
            />
            <Field
              label="Tenure (years)"
              name="tenure"
              type="number"
              min="0.01"
              max="100"
              step="any"
              required
              defaultValue={data.tenure}
            />
          </div>
          {!lending && (
            <>
              <label className="check">
                <input
                  name="emiType"
                  type="checkbox"
                  checked={!!data.emiType}
                  onChange={(e) =>
                    change({ ...data, emiType: e.target.checked })
                  }
                />
                Regular EMI repayments
              </label>
              {data.emiType && (
                <Field
                  label="Monthly EMI"
                  name="emi"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  defaultValue={data.emi}
                />
              )}
              <p className="form-note">
                Total owed uses annual {data.emiType ? "compound" : "simple"}{" "}
                interest over the full tenure.{" "}
                {data.emiType ? "EMI is the regular payment amount." : ""}
              </p>
            </>
          )}
        </>
      )}
    </>
  );
}
export function TransactionForm({ state, initial = {}, onSave, onClose }) {
  const [type, setType] = useState(initial.type || "Expense"),
    [cause, setCause] = useState(initial.causeClass || "Goods & Services"),
    [category, setCategory] = useState(initial.investmentCategory || "Stocks"),
    [debtData, setDebtData] = useState({
      ...initial,
      debtCategory: initial.debtCategory || "Friendly",
    }),
    [selected, setSelected] = useState(
      initial.debtIdentifier || assetName(initial),
    ),
    [quantity, setQuantity] = useState(initial.quantity || ""),
    [price, setPrice] = useState(
      initial.avgPrice || initial.avgSellPrice || "",
    ),
    [amount, setAmount] = useState(initial.amount || ""),
    [debtName, setDebtName] = useState(initial.debtName || "");
  const availableState = initial.id
    ? {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== initial.id),
      }
    : state;
  const positions = holdings(availableState).filter(
      (h) => !h.closed && h.category === category,
    ),
    loans = debts(availableState).filter(
      (d) => d.remaining > 0 || d.debtName === initial.debtName,
    );
  const assetActivity = ["Investment", "Investment Redemption"].includes(cause),
    sale = cause === "Investment Redemption",
    equity = assetActivity && ["Stocks", "Business"].includes(category),
    loan = cause === "Debt" || (cause === "Investment" && category === "Debt");
  const accountOptions = opts(
    state.accounts.map((a) => ({
      value: a.id,
      label: `${a.name} · ${money(a.balance, state.profile.currency)}`,
    })),
    "Choose an account",
  );
  function changeType(v) {
    setType(v);
    setCause(CAUSES[v][0] || "");
  }
  function chooseHolding(key) {
    setSelected(key);
  }
  return (
    <Modal
      title={initial.id ? "Edit activity" : "Make a little progress"}
      subtitle="One entry keeps your whole picture connected."
      onClose={onClose}
    >
      <FormShell
        onClose={onClose}
        submitLabel={initial.id ? "Save changes" : "Add activity"}
        onSubmit={async (form) => {
          const values = Object.fromEntries(form),
            t = {
              ...initial,
              ...values,
              type,
              causeClass: type === "Transfer" ? "" : cause,
              date: values.date,
              amount:
                equity && price
                  ? Math.round(Number(quantity) * Number(price) * 100) / 100
                  : values.amount,
            };
          if (assetActivity) {
            t.investmentCategory = category;
            if (sale) {
              const h = positions.find(
                (h) => (category === "Debt" ? h.id : h.name) === selected,
              );
              if (!h && !initial.id)
                throw Error("Choose a holding to sell or receive from.");
              if (h) {
                t.stockName = category === "Stocks" ? h.name : undefined;
                t.businessName = category === "Business" ? h.name : undefined;
                t.property = category === "Real Estate" ? h.name : undefined;
                t.debtIdentifier = category === "Debt" ? h.id : undefined;
              }
            }
          }
          if (loan) {
            t.debtCategory = debtData.debtCategory;
            t.emiType = category !== "Debt" && debtData.emiType;
            t.interest = t.debtCategory === "Friendly" ? 0 : values.interest;
            t.tenure =
              t.debtCategory === "Friendly" ? "Extended" : values.tenure;
          }
          if (cause === "Debt Repayment") t.debtName = debtName;
          if (cause === "Investment" && category === "Real Estate")
            t.value = t.amount;
          await onSave(t);
          onClose();
        }}
      >
        <div className="segmented">
          {["Expense", "Income", "Transfer"].map((v) => (
            <button
              type="button"
              key={v}
              className={v === type ? "selected" : ""}
              onClick={() => changeType(v)}
            >
              {v === "Expense"
                ? "Money out"
                : v === "Income"
                  ? "Money in"
                  : "Transfer"}
            </button>
          ))}
        </div>
        <div className="form-grid">
          <Field
            label="Date"
            name="date"
            type="date"
            required
            defaultValue={initial.date || today()}
          />
          {type !== "Transfer" && (
            <Select
              label="Purpose"
              value={cause}
              onChange={(e) => {
                setCause(e.target.value);
                setAmount("");
              }}
              options={CAUSES[type].map((v) => ({
                value: v,
                label:
                  {
                    "Physical Compensation": "Salary & work",
                    "Goods & Services": "Everyday spending",
                    Debt: "Borrow money",
                    "Investment Redemption": "Sell / receive investment",
                    "Debt Repayment": "Repay a debt",
                  }[v] || v,
              }))}
            />
          )}
        </div>
        {assetActivity && (
          <Select
            label="Investment type"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSelected("");
            }}
            options={ASSET_TYPES.map((v) => ({
              value: v,
              label: v === "Debt" ? "Money lent" : v,
            }))}
          />
        )}
        {assetActivity && sale && (
          <Select
            label={
              category === "Debt" ? "Loan to receive from" : "Holding to sell"
            }
            required
            value={selected}
            onChange={(e) => chooseHolding(e.target.value)}
            options={opts(
              positions.map((h) => ({
                value: category === "Debt" ? h.id : h.name,
                label: `${h.name} · ${category === "Debt" ? money(h.value, state.profile.currency) : category === "Real Estate" ? "property" : h.quantity + " units"}`,
              })),
            )}
          />
        )}
        {assetActivity && !sale && category !== "Debt" && (
          <Field
            label={
              category === "Stocks"
                ? "Stock / fund name"
                : category === "Business"
                  ? "Business name"
                  : "Property name"
            }
            name={
              category === "Stocks"
                ? "stockName"
                : category === "Business"
                  ? "businessName"
                  : "propertyName"
            }
            required
            defaultValue={
              initial.stockName || initial.businessName || initial.propertyName
            }
          />
        )}
        {assetActivity && category === "Real Estate" && !sale && (
          <div className="form-grid">
            <Field
              label="Address (optional)"
              name="address"
              defaultValue={initial.address}
            />
            <Field
              label="Dimensions (optional)"
              name="dimensions"
              defaultValue={initial.dimensions}
            />
          </div>
        )}
        {loan && (
          <DebtFields
            data={debtData}
            change={setDebtData}
            lending={cause === "Investment"}
          />
        )}
        {cause === "Debt Repayment" && (
          <Select
            label="Debt to repay"
            required
            value={debtName}
            onChange={(e) => {
              setDebtName(e.target.value);
              const d = loans.find((d) => d.debtName === e.target.value);
              if (d?.emiType)
                setAmount(
                  Math.min(Number(d.emi), Math.round(d.remaining * 100) / 100),
                );
            }}
            options={opts(
              loans.map((d) => ({
                value: d.debtName,
                label: `${d.debtName} · ${money(d.remaining, state.profile.currency)} remaining`,
              })),
            )}
          />
        )}
        {cause === "Dividend" && (
          <>
            <Select
              label="Income source"
              name="dividendCategory"
              defaultValue={initial.dividendCategory || "Stock"}
              options={["Stock", "Business", "Real estate"]}
            />
            <Field
              label="Asset / property name"
              name="asset"
              required
              defaultValue={initial.asset || initial.property}
            />
          </>
        )}
        {equity && (
          <div className="form-grid">
            <Field
              label="Quantity"
              name="quantity"
              type="number"
              min="0.000001"
              step="any"
              value={quantity}
              required
              onChange={(e) => setQuantity(e.target.value)}
            />
            <Field
              label={
                sale
                  ? "Sale price per unit (optional)"
                  : "Price per unit (optional)"
              }
              name={sale ? "avgSellPrice" : "avgPrice"}
              type="number"
              min="0.000001"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
        )}
        <div className="amount-field">
          <Field
            label={equity && price ? "Calculated total" : "Amount"}
            name="amount"
            type="number"
            required
            min="0.01"
            step="0.01"
            value={
              equity && price
                ? (Number(quantity) * Number(price)).toFixed(2)
                : amount
            }
            readOnly={!!(equity && price)}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span>{state.profile.currency}</span>
        </div>
        {type === "Transfer" ? (
          <div className="form-grid">
            <Select
              label="From account"
              name="source"
              required
              defaultValue={initial.source || ""}
              options={accountOptions}
            />
            <Select
              label="To account"
              name="destination"
              required
              defaultValue={initial.destination || ""}
              options={accountOptions}
            />
          </div>
        ) : (
          <Select
            label={type === "Income" ? "Received into" : "Paid from"}
            name="sourceAccount"
            required
            defaultValue={
              initial.sourceAccount ||
              initial.depositTo ||
              state.accounts[0]?.id ||
              ""
            }
            options={accountOptions}
          />
        )}
        {cause === "Goods & Services" && (
          <Field
            label="Spending category"
            hint="Choose an existing category or type a new one."
          >
            <input
              name="category"
              list="category-options"
              required
              defaultValue={initial.category}
            />
            <datalist id="category-options">
              {[
                ...new Set(
                  [...state.categories, ...state.budgetCategories].map(
                    (c) => c.name,
                  ),
                ),
              ].map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>
        )}
        <Field
          label="Description"
          name="description"
          defaultValue={initial.description}
          placeholder="What was it for?"
        />
        {!loan && type !== "Transfer" && (
          <Field
            label={type === "Income" ? "Payer (optional)" : "Payee (optional)"}
            name={type === "Income" ? "payer" : "payee"}
            defaultValue={initial.payer || initial.payee}
          />
        )}
        <details>
          <summary>Add a note</summary>
          <Field label="Notes">
            <textarea name="notes" rows="3" defaultValue={initial.notes} />
          </Field>
        </details>
        {!state.accounts.length && (
          <p className="form-note">
            Add an account first so this activity has somewhere to land.
          </p>
        )}
      </FormShell>
    </Modal>
  );
}
export function AccountForm({ initial = {}, onSave, onClose }) {
  return (
    <Modal
      title={initial.id ? "Edit account" : "A home for your money"}
      subtitle="Use a current balance when setting up an existing account."
      onClose={onClose}
    >
      <FormShell
        onClose={onClose}
        onSubmit={async (fd) => {
          await onSave({ ...initial, ...Object.fromEntries(fd) });
          onClose();
        }}
      >
        <Field
          label="Account name"
          name="name"
          required
          defaultValue={initial.name}
          placeholder="e.g. Everyday account"
        />
        <Select
          label="Account type"
          name="type"
          defaultValue={initial.type || "Bank account"}
          options={ACCOUNT_TYPES}
        />
        <Field
          label={
            initial.id
              ? "Reconciled current balance"
              : "Current / starting balance"
          }
          hint={
            initial.id
              ? "Changing this is an explicit balance reconciliation. Existing activity is preserved."
              : "Historical investments and debts will not change this balance."
          }
          name="balance"
          type="number"
          step="0.01"
          required
          defaultValue={initial.balance ?? 0}
        />
        <Field label="Notes">
          <textarea name="notes" defaultValue={initial.notes} />
        </Field>
      </FormShell>
    </Modal>
  );
}
export function BudgetForm({ initial = {}, month, onSave, onClose }) {
  return (
    <Modal
      title={
        initial.id ? "Give your budget a tune-up" : "Make room for what matters"
      }
      subtitle={`Monthly plan · ${month}`}
      onClose={onClose}
    >
      <FormShell
        onClose={onClose}
        onSubmit={async (fd) => {
          await onSave({ ...initial, ...Object.fromEntries(fd) });
          onClose();
        }}
      >
        <Field
          label="Category name"
          hint={
            initial.id
              ? "Renaming does not relabel past activity. Existing activity stays in its original category."
              : "Use the same category name when recording spending."
          }
          name="name"
          required
          defaultValue={initial.name}
        />
        <Field
          label="Monthly limit"
          name="limit"
          type="number"
          step="0.01"
          required
          defaultValue={initial.monthlyBudgets?.[month] ?? 0}
        />
        <Field label="Notes">
          <textarea name="notes" defaultValue={initial.notes} />
        </Field>
      </FormShell>
    </Modal>
  );
}
export function HistoricalForm({
  kind = "asset",
  initial = {},
  onSave,
  onClose,
}) {
  const [category, setCategory] = useState(initial.category || "Stocks"),
    [data, setData] = useState({
      ...initial,
      debtCategory: initial.debtCategory || "Friendly",
    });
  const liability = kind === "debt",
    lending = !liability && category === "Debt";
  return (
    <Modal
      title={
        initial.id
          ? "Edit opening record"
          : liability
            ? "Bring an existing debt"
            : "Bring an existing investment"
      }
      subtitle="For something you held before using Serva. This will not move cash."
      onClose={onClose}
    >
      <FormShell
        onClose={onClose}
        onSubmit={async (fd) => {
          const a = {
            ...initial,
            ...Object.fromEntries(fd),
            ...(liability ? { type: "debt", status: "active" } : { category }),
            emiType: liability && !!data.emiType,
          };
          if (liability || lending) {
            a.debtCategory = data.debtCategory;
            a.interest = a.debtCategory === "Friendly" ? 0 : a.interest;
            a.tenure = a.debtCategory === "Friendly" ? "Extended" : a.tenure;
          }
          await onSave(a);
          onClose();
        }}
      >
        {!liability && (
          <Select
            label="Investment type"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={ASSET_TYPES.map((v) => ({
              value: v,
              label: v === "Debt" ? "Money lent" : v,
            }))}
          />
        )}
        {liability || lending ? (
          <DebtFields data={data} change={setData} lending={lending} />
        ) : (
          <>
            <Field
              label={
                category === "Stocks"
                  ? "Stock / fund name"
                  : category === "Business"
                    ? "Business name"
                    : "Property name"
              }
              name={
                category === "Stocks"
                  ? "stockName"
                  : category === "Business"
                    ? "businessName"
                    : "propertyName"
              }
              required
              defaultValue={
                initial.stockName ||
                initial.businessName ||
                initial.propertyName
              }
            />
            {category !== "Real Estate" && (
              <Field
                label="Quantity held at start"
                name="quantity"
                required
                type="number"
                min="0.000001"
                step="any"
                defaultValue={initial.quantity}
              />
            )}
          </>
        )}
        <div className="form-grid">
          <Field
            label={
              liability || lending ? "Original principal" : "Acquisition cost"
            }
            name="amount"
            required
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={initial.amount || initial.value}
          />
          <Field
            label="Original date"
            name="originalDate"
            required
            type="date"
            defaultValue={initial.originalDate || today()}
          />
        </div>
        {(liability || lending) && (
          <Field
            label={
              liability
                ? "Already repaid before Serva"
                : "Already received before Serva"
            }
            name={liability ? "paidTillNow" : "receivedTillNow"}
            type="number"
            min="0"
            step="0.01"
            defaultValue={initial.paidTillNow || initial.receivedTillNow || 0}
          />
        )}
        {category === "Real Estate" && !liability && (
          <>
            <Field
              label="Address"
              name="address"
              defaultValue={initial.address}
            />
            <Field
              label="Dimensions"
              name="dimensions"
              defaultValue={initial.dimensions}
            />
          </>
        )}
        <Field label="Notes">
          <textarea name="notes" defaultValue={initial.notes} />
        </Field>
      </FormShell>
    </Modal>
  );
}
export function Confirmation({
  title,
  children,
  onConfirm,
  onClose,
  confirmLabel = "Continue",
  danger = false,
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="confirmation">{children}</div>
      <FormShell
        onClose={onClose}
        submitLabel={confirmLabel}
        onSubmit={async () => {
          await onConfirm();
          onClose();
        }}
      >
        {danger && (
          <p className="form-note">
            You can undo this change from the notification after saving.
          </p>
        )}
      </FormShell>
    </Modal>
  );
}
export function Guide({ onClose }) {
  return (
    <Modal
      title="Money, in perspective"
      subtitle="A quick guide to your Serva workspace."
      onClose={onClose}
    >
      <div className="guide">
        <h3>Start with where your money lives</h3>
        <p>
          Add your accounts with current balances. Bring existing investments
          and debts separately: opening records do not move cash.
        </p>
        <h3>Record once. Connect everything.</h3>
        <p>
          Choose money in, money out, or a transfer. Buying or selling an
          investment also updates your holdings. A repayment reduces the linked
          debt.
        </p>
        <h3>Read the numbers in context</h3>
        <p>
          Monthly income includes salary, dividends and sale proceeds. Borrowing
          is shown separately. Transfers never count as income or spending.
          Holdings show acquisition cost, not live market value.
        </p>
        <h3>Debt totals are estimates</h3>
        <p>
          Interest-bearing debts show full-tenure simple interest or annual
          compound interest for EMI debts, minus repayments. They are not
          today’s payoff quote. Confirm settlement amounts with your lender.
        </p>
        <h3>Your data, your choice</h3>
        <p>
          Local data stays in this browser and is not encrypted. Export a JSON
          backup from Settings. Import previews changes and can be undone. Demo
          data has its own workspace.
        </p>
        <Button onClick={onClose}>Got it</Button>
      </div>
    </Modal>
  );
}
