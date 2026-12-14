"use client";

import { useState, useEffect, useCallback } from "react";
import type { Category } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCategoryName } from "@/lib/hooks/use-category-name";

const DEFAULT_COLORS = [
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#3B82F6",
  "#F97316",
  "#64748B",
];

const POPULAR_ICONS = [
  "🍔",
  "🚗",
  "🛍️",
  "📄",
  "💊",
  "🎬",
  "💰",
  "📦",
  "✈️",
  "🏠",
  "📱",
  "🎓",
  "🏋️",
  "☕",
  "🎮",
  "👶",
  "🐕",
  "💇",
  "🔧",
  "🎁",
];

export default function CategoriesPage() {
  const t = useTranslations("categories");
  const tc = useTranslations("common");
  const catName = useCategoryName();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("📦");
  const [newColor, setNewColor] = useState("#6366F1");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd() {
    if (!newName.trim()) return;
    setAdding(true);
    setAddError(null);

    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), icon: newIcon, color: newColor }),
    });

    if (!res.ok) {
      const err = await res.json();
      setAddError(err.error ?? "Failed to create category");
      setAdding(false);
      return;
    }

    setNewName("");
    setNewIcon("📦");
    setNewColor("#6366F1");
    setShowAdd(false);
    setAdding(false);
    load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    await fetch(`/api/categories/${deleteTarget.id}`, { method: "DELETE" });
    setDeleteTarget(null);
    setDeleting(false);
    load();
  }

  const defaultCategories = categories.filter((c) => c.is_default);
  const customCategories = categories.filter((c) => !c.is_default);

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-40 bg-muted" />
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
        </div>
        <Button
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => {
            setShowAdd(true);
            setAddError(null);
          }}
        >
          <Plus className="h-4 w-4 me-1" /> {t("newShort")}
        </Button>
      </div>

      {/* Custom categories */}
      {customCategories.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-foreground">{t("yourCategories")}</h2>
          {customCategories.map((cat) => (
            <CategoryRow
              key={cat.id}
              category={cat}
              onDelete={() => setDeleteTarget(cat)}
              canDelete
            />
          ))}
        </section>
      )}

      {/* Default categories */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-foreground">{t("defaultCategories")}</h2>
        {defaultCategories.map((cat) => (
          <CategoryRow key={cat.id} category={cat} onDelete={() => {}} canDelete={false} />
        ))}
      </section>

      {/* Add category dialog */}
      <Dialog
        open={showAdd}
        onOpenChange={(open) => {
          if (!open) setShowAdd(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("newCategory")}</DialogTitle>
            <DialogDescription>{t("createSub")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="cat-name">{t("name")}</Label>
              <Input
                id="cat-name"
                placeholder={t("namePlaceholder")}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="bg-card border-border"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("icon")}</Label>
              <div className="flex flex-wrap gap-2">
                {POPULAR_ICONS.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setNewIcon(icon)}
                    className={`h-9 w-9 flex items-center justify-center rounded-lg text-lg transition-all ${
                      newIcon === icon
                        ? "bg-primary/15 ring-2 ring-primary scale-110"
                        : "bg-secondary hover:bg-secondary/80"
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("color")}</Label>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewColor(color)}
                    className={`h-8 w-8 rounded-full transition-all ${
                      newColor === color
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110"
                        : ""
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/50 p-3">
              <span className="text-xl">{newIcon}</span>
              <span className="font-medium text-foreground">{newName || "Category name"}</span>
              <span
                className="ml-auto inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: newColor }}
              />
            </div>

            {addError && <p className="text-sm text-destructive">{addError}</p>}

            <div className="flex gap-2 pt-2">
              <Button
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={handleAdd}
                disabled={adding || !newName.trim()}
              >
                {adding ? "Creating…" : "Create category"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              {t("deleteTitle")}
            </DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  {t.rich("confirmDelete", {
                    category: `${deleteTarget.icon} ${catName(deleteTarget.name)}`,
                    b: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
                  })}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">{t("whatWillHappen")}</p>
            <ul className="list-disc list-inside space-y-0.5 text-xs">
              <li>
                {t("deleteMoveWarning")}{" "}
                <span className="font-medium text-foreground">📦 {t("otherCategory")}</span>
              </li>
              <li>{t("deleteBudgetWarning")}</li>
              <li>{t("deleteRulesWarning")}</li>
            </ul>
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              className="flex-1 border-border"
              onClick={() => setDeleteTarget(null)}
            >
              {tc("cancel")}
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete category"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryRow({
  category,
  onDelete,
  canDelete,
}: {
  category: Category;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const t = useTranslations("categories");
  const catName = useCategoryName();
  return (
    <div className="group rounded-2xl border border-border bg-card shadow-soft p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl text-lg"
          style={{ backgroundColor: (category.color ?? "#888") + "18" }}
        >
          {category.icon}
        </span>
        <div>
          <p className="font-medium text-foreground">{catName(category.name)}</p>
          <p className="text-xs text-muted-foreground">
            {category.is_default ? t("defaultLabel") : t("customLabel")}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: category.color ?? "#888" }}
        />
        {canDelete && (
          <button
            onClick={onDelete}
            className="text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all p-1"
            aria-label={t("deleteLabel")}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
