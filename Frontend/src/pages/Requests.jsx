import { useState } from "react";
import {
  Check,
  ClipboardList,
  Inbox,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { endpoints } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Badge,
  Empty,
  ErrorBox,
  Loading,
  LoopTracker,
  PageHeader,
  normalizeStatus,
  useFeedback,
  useResource,
} from "../components/UI.jsx";

const FILTERS = [
  ["all", "All"],
  ["active", "In progress"],
  ["closed", "Finished"],
];

const CLOSED = ["returned", "rejected"];

const applyFilter = (rows, filter) => {
  if (filter === "active")
    return rows.filter((row) => !CLOSED.includes(normalizeStatus(row.status)));
  if (filter === "closed")
    return rows.filter((row) => CLOSED.includes(normalizeStatus(row.status)));
  return rows;
};

function useRequests(role) {
  const { user } = useAuth();

  return useResource(async () => {
    const result = await endpoints.myRequests();
    const all = Array.isArray(result) ? result : result?.requests || [];
    const field = role === "borrower" ? "borrower_id" : "owner_id";

    return all.filter((row) => String(row[field]) === String(user?.id));
  }, [role, user?.id]);
}

function Filters({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map(([key, label]) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`chip ${value === key ? "chip-active" : ""}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function RequestCard({ request, subtitle, actions }) {
  const status = normalizeStatus(request.status);

  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold">
            {request.item_name || `Request #${request.id}`}
          </h3>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <Badge status={status} />
      </div>

      {request.note && (
        <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm leading-6 text-muted">
          “{request.note}”
        </p>
      )}

      <div className="mt-6">
        <LoopTracker status={status} />
      </div>

      {actions && (
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          {actions}
        </div>
      )}
    </article>
  );
}

function useRequestAction(reload) {
  const feedback = useFeedback();
  const [busyId, setBusyId] = useState(null);

  const run = async (request, options, action) => {
    const confirmed = await feedback.confirm(options);
    if (!confirmed) return;

    setBusyId(request.id);

    try {
      await action();
      feedback.success(options.successTitle, options.successMessage);
      reload();
    } catch (error) {
      feedback.error("That didn't go through", error.message);
    } finally {
      setBusyId(null);
    }
  };

  return { busyId, run };
}

export function MyRequests() {
  const [filter, setFilter] = useState("all");
  const { data, error, loading, reload } = useRequests("borrower");
  const { busyId, run } = useRequestAction(reload);

  const rows = applyFilter(data || [], filter);

  const requestReturn = (request) =>
    run(
      request,
      {
        title: "Request to return this item?",
        message: `The owner of ${request.item_name} will be asked to confirm they have it back.`,
        confirmLabel: "Request return",
        successTitle: "Return requested",
        successMessage: "The owner will confirm once they have the item.",
      },
      () => endpoints.returnRequest(request.id),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My requests"
        subtitle="Follow each item from the first ask to the final return."
      >
        <button onClick={reload} className="btn btn-ghost">
          <RefreshCw size={16} /> Refresh
        </button>
      </PageHeader>

      <Filters value={filter} onChange={setFilter} />
      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading />
      ) : rows.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              subtitle={`${request.requested_days} ${
                request.requested_days === 1 ? "day" : "days"
              } requested`}
              actions={
                normalizeStatus(request.status) === "approved" && (
                  <button
                    disabled={busyId === request.id}
                    onClick={() => requestReturn(request)}
                    className="btn btn-primary"
                  >
                    <RotateCcw size={15} />
                    {busyId === request.id ? "Sending" : "Request return"}
                  </button>
                )
              }
            />
          ))}
        </div>
      ) : (
        <Empty
          icon={ClipboardList}
          title={filter === "all" ? "No requests yet" : "Nothing in this view"}
          desc="When you ask to borrow an item, you can follow it here until it's returned."
        >
          <Link to="/app/marketplace" className="btn btn-primary">
            Browse the marketplace
          </Link>
        </Empty>
      )}
    </div>
  );
}

export function IncomingRequests() {
  const [filter, setFilter] = useState("all");
  const { data, error, loading, reload } = useRequests("owner");
  const { busyId, run } = useRequestAction(reload);

  const rows = applyFilter(data || [], filter);

  const decide = (request, decision) => {
    const approve = decision === "approve";

    return run(
      request,
      {
        title: approve ? "Approve this request?" : "Reject this request?",
        message: approve
          ? `${request.borrower_name || "The borrower"} will be told they can borrow ${request.item_name}.`
          : `${request.borrower_name || "The borrower"} will be told you can't lend ${request.item_name}.`,
        confirmLabel: approve ? "Approve" : "Reject",
        tone: approve ? "default" : "danger",
        successTitle: approve ? "Request approved" : "Request rejected",
        successMessage: "The borrower has been notified.",
      },
      () => endpoints.decide(request.id, decision),
    );
  };

  const confirmReturn = (request) =>
    run(
      request,
      {
        title: "Is the item back with you?",
        message: `Confirm only after you have ${request.item_name} in hand. You'll earn 10 credits.`,
        confirmLabel: "Yes, I have it",
        successTitle: "Return confirmed",
        successMessage: "You earned 10 credits.",
      },
      () => endpoints.confirmReturn(request.id),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incoming requests"
        subtitle="Reply to borrowers and confirm when your items come back."
      >
        <button onClick={reload} className="btn btn-ghost">
          <RefreshCw size={16} /> Refresh
        </button>
      </PageHeader>

      <Filters value={filter} onChange={setFilter} />
      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading />
      ) : rows.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map((request) => {
            const status = normalizeStatus(request.status);
            const busy = busyId === request.id;

            return (
              <RequestCard
                key={request.id}
                request={request}
                subtitle={`${request.borrower_name || "A student"} · ${
                  request.requested_days
                } ${request.requested_days === 1 ? "day" : "days"}`}
                actions={
                  status === "pending" ? (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => decide(request, "reject")}
                        className="btn btn-danger"
                      >
                        <X size={15} /> Reject
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => decide(request, "approve")}
                        className="btn btn-primary"
                      >
                        <Check size={15} /> Approve
                      </button>
                    </>
                  ) : status === "return_requested" ? (
                    <button
                      disabled={busy}
                      onClick={() => confirmReturn(request)}
                      className="btn btn-sun"
                    >
                      <Check size={15} /> Confirm return
                    </button>
                  ) : null
                }
              />
            );
          })}
        </div>
      ) : (
        <Empty
          icon={Inbox}
          title={
            filter === "all" ? "Nothing to review yet" : "Nothing in this view"
          }
          desc="When someone asks to borrow an item you shared, it will show up here."
        />
      )}
    </div>
  );
}
