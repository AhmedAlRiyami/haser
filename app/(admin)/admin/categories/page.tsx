"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Category = { id: string; name: string; icon: string; color: string };

function CategoryForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Category;
  onSave: (data: { name: string; icon: string; color: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "📦");
  const [color, setColor] = useState(initial?.color ?? "#94a3b8");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim() || !icon.trim()) return toast.error("Name and icon are required");
    setSaving(true);
    await onSave({ name: name.trim(), icon: icon.trim(), color });
    setSaving(false);
  }

  return (
    <div className="space-y-4 pt-1">
      <div className="space-y-1.5">
        <Label>Name</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Groceries"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Icon (emoji)</Label>
          <Input
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="🛒"
            className="text-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-10 w-12 rounded border border-border cursor-pointer bg-transparent"
            />
            <Input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="#94a3b8"
              className="font-mono text-xs"
            />
          </div>
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          className="flex-1 bg-amber-500 hover:bg-amber-600 text-amber-950"
          onClick={submit}
          disabled={saving}
        >
          {saving ? "Saving…" : initial ? "Update" : "Create"}
        </Button>
        <Button variant="outline" className="flex-1 border-border" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setCategories(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(body: { name: string; icon: string; color: string }) {
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast.success("Category created");
      setShowAdd(false);
      load();
    } else toast.error("Failed to create");
  }

  async function handleUpdate(id: string, body: { name: string; icon: string; color: string }) {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast.success("Category updated");
      setEditing(null);
      load();
    } else toast.error("Failed to update");
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category? It will be removed for all users.")) return;
    setDeleting(id);
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    setDeleting(null);
    if (res.ok) {
      toast.success("Deleted");
      load();
    } else toast.error("Failed to delete");
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-foreground">Default Categories</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Global categories visible to all users
          </p>
        </div>
        <Button
          className="bg-amber-500 hover:bg-amber-600 text-amber-950"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="h-4 w-4 mr-1" /> New
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-4 py-3 group">
              <div className="flex items-center gap-3">
                <span className="text-xl">{c.icon}</span>
                <div>
                  <p className="text-sm font-medium text-foreground">{c.name}</p>
                  <span
                    className="inline-block w-3 h-3 rounded-full mt-0.5"
                    style={{ backgroundColor: c.color }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setEditing(c)}
                  className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  disabled={deleting === c.id}
                  className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={(o) => !o && setShowAdd(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New default category</DialogTitle>
          </DialogHeader>
          <CategoryForm onSave={handleCreate} onCancel={() => setShowAdd(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit category</DialogTitle>
          </DialogHeader>
          {editing && (
            <CategoryForm
              initial={editing}
              onSave={(body) => handleUpdate(editing.id, body)}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
