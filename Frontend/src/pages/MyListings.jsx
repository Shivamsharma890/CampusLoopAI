import { useState } from "react";
import { Eye, Loader2, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { endpoints } from "../services/api.js";
import {
  Badge,
  Empty,
  ErrorBox,
  ItemFormFields,
  ItemThumb,
  Loading,
  Modal,
  PageHeader,
  useFeedback,
  useImagePicker,
  useResource,
} from "../components/UI.jsx";

function EditListingDialog({ item, onClose, onSaved }) {
  const feedback = useFeedback();
  const picker = useImagePicker(item.image_url || "");
  const [form, setForm] = useState({
    name: item.name || "",
    description: item.description || "",
    category: item.category || "Other",
    condition: item.condition || "Good",
  });
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      let imageUrl = picker.preview || null;

      if (picker.file) {
        const uploaded = await endpoints.uploadImage(picker.file);
        imageUrl = uploaded.image_url;
      }

      await endpoints.updateItem(item.id, {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        image_url: imageUrl,
      });

      feedback.success("Listing updated", `${form.name.trim()} was saved.`);
      onSaved();
    } catch (error) {
      feedback.error("Could not save changes", error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <form onSubmit={save}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold">Edit listing</h2>
            <p className="mt-1 text-sm text-muted">
              Update the details borrowers see.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-muted hover:bg-pine-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6">
          <ItemFormFields form={form} setForm={setForm} picker={picker} />
        </div>

        <div className="mt-7 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancel
          </button>
          <button disabled={saving} className="btn btn-primary">
            {saving ? "Saving" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function MyListings() {
  const feedback = useFeedback();
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const { data, error, loading, reload } = useResource(async () => {
    const result = await endpoints.myItems();
    return Array.isArray(result) ? result : result?.items || [];
  });

  const items = data || [];
  const availableCount = items.filter((item) => item.is_available).length;

  const remove = async (item) => {
    const confirmed = await feedback.confirm({
      title: `Delete "${item.name}"?`,
      message: "This listing will be removed for good. This can't be undone.",
      confirmLabel: "Delete listing",
      tone: "danger",
    });

    if (!confirmed) return;

    setDeletingId(item.id);

    try {
      await endpoints.deleteItem(item.id);
      feedback.success("Listing deleted", `${item.name} was removed.`);
      reload();
    } catch (err) {
      feedback.error("Could not delete this listing", err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <Loading />;

  const stats = [
    ["Total listings", items.length, "text-ink"],
    ["Available now", availableCount, "text-pine-600"],
    ["Currently lent out", items.length - availableCount, "text-sun-700"],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My listings"
        subtitle="Everything you have shared with your campus."
      >
        <Link to="/app/add-item" className="btn btn-primary">
          <Plus size={17} /> Share an item
        </Link>
      </PageHeader>

      <ErrorBox>{error}</ErrorBox>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, tone]) => (
          <div key={label} className="card p-5">
            <p className="text-sm text-muted">{label}</p>
            <p
              className={`mt-1.5 font-display text-3xl font-extrabold ${tone}`}
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      {items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="card overflow-hidden">
              <div className="relative">
                <ItemThumb item={item} className="h-44 w-full" />
                <span className="absolute left-3 top-3">
                  <Badge
                    status={item.is_available ? "available" : "unavailable"}
                  />
                </span>
              </div>

              <div className="p-4">
                <p className="text-xs font-semibold text-pine-600">
                  {item.category || "Other"}
                  <span className="text-muted">
                    {" "}
                    · {item.condition || "Good"}
                  </span>
                </p>
                <h2 className="mt-1 truncate text-lg font-bold">{item.name}</h2>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
                  {item.description || "No description added yet."}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-line pt-3.5">
                  <Link
                    to={`/items/${item.id}`}
                    className="mr-auto inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-pine-700"
                  >
                    <Eye size={16} /> View
                  </Link>
                  <button
                    onClick={() => setEditing(item)}
                    className="btn btn-ghost !px-3 !py-2"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    onClick={() => remove(item)}
                    disabled={deletingId === item.id}
                    className="btn btn-danger !px-3 !py-2"
                    aria-label={`Delete ${item.name}`}
                  >
                    {deletingId === item.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          icon={Package}
          title="You haven't shared anything yet"
          desc="Items you share will show up here, and in the marketplace for everyone else."
        >
          <Link to="/app/add-item" className="btn btn-primary">
            Share your first item
          </Link>
        </Empty>
      )}

      {editing && (
        <EditListingDialog
          key={editing.id}
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
