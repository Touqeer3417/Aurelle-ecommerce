"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createCategory, renameCategory, deleteCategory } from "@/actions/category.actions";
import type { CategoryDTO } from "@/types";

export function CategoryManager({ categories }: { categories: CategoryDTO[] }) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleting, setDeleting] = useState<CategoryDTO | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    const result = await createCategory({ name: newName, description: newDescription });
    setCreating(false);
    if (result.success) {
      toast.success(`Category "${newName}" created`);
      setNewName("");
      setNewDescription("");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  const openEdit = (category: CategoryDTO) => {
    setEditing(category);
    setEditName(category.name);
    setEditDescription(category.description ?? "");
  };

  const handleRename = async () => {
    if (!editing || savingEdit) return;
    setSavingEdit(true);
    const result = await renameCategory(editing.id, { name: editName, description: editDescription });
    setSavingEdit(false);
    if (result.success) {
      toast.success("Category updated");
      setEditing(null);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  const handleDelete = async () => {
    if (!deleting || deletingBusy) return;
    setDeletingBusy(true);
    const result = await deleteCategory(deleting.id);
    setDeletingBusy(false);
    if (result.success) {
      toast.success(`Category "${deleting.name}" deleted`);
      setDeleting(null);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <div>
          <Label htmlFor="newCategory">Name</Label>
          <Input
            id="newCategory"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Outerwear"
            required
            className="mt-1 w-48"
          />
        </div>
        <div className="min-w-52 flex-1">
          <Label htmlFor="newCategoryDesc">Description (optional)</Label>
          <Input
            id="newCategoryDesc"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="mt-1"
          />
        </div>
        <Button type="submit" disabled={creating}>
          <Plus className="h-4 w-4" /> {creating ? "Adding…" : "Add category"}
        </Button>
      </form>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Products</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id}>
                <TableCell className="font-medium">{category.name}</TableCell>
                <TableCell className="text-muted-foreground">{category.slug}</TableCell>
                <TableCell className="max-w-[260px] truncate text-muted-foreground">
                  {category.description ?? "—"}
                </TableCell>
                <TableCell className="text-right">{category.productCount}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(category)} aria-label={`Edit ${category.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleting(category)} aria-label={`Delete ${category.name}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit category</DialogTitle>
            <DialogDescription>Renaming does not change the category URL slug.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="editCategoryName">Name</Label>
              <Input id="editCategoryName" value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="editCategoryDesc">Description</Label>
              <Input id="editCategoryDesc" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleRename} disabled={savingEdit}>
              {savingEdit ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete category</DialogTitle>
            <DialogDescription>
              Delete “{deleting?.name}”?
              {deleting && deleting.productCount > 0
                ? ` It still has ${deleting.productCount} product${deleting.productCount === 1 ? "" : "s"} — deletion will be blocked until you reassign them.`
                : " This cannot be undone."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deletingBusy}>
              {deletingBusy ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
