"use client";

import * as React from "react";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, Check, Plus, GripVertical, Trash2 } from "lucide-react";
import { getShortUrlDisplay } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PhonePreview } from "@/components/bio/phone-preview";
import type { SocialLinks, ThemeConfig } from "@/db/schema";

export interface DashboardLinkItem {
  id: string;
  title: string;
  url: string;
  isActive: boolean;
  isFeatured: boolean;
  position: number;
  clickCount: number;
}

interface LinksEditorProps {
  initialLinks: DashboardLinkItem[];
  user: {
    name: string;
    username: string;
    bio: string;
    avatarUrl: string | null;
    socialLinks: SocialLinks;
    hideBranding: boolean;
  };
  theme?: Partial<ThemeConfig>;
}

interface SortableCardProps {
  item: DashboardLinkItem;
  isEditing: boolean;
  onStartEdit: (item: DashboardLinkItem) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: string, title: string, url: string) => Promise<void>;
  onToggle: (id: string, next: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function SortableLinkCard({
  item,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onToggle,
  onDelete,
}: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const [title, setTitle] = React.useState(item.title);
  const [url, setUrl] = React.useState(item.url);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(item.title);
    setUrl(item.url);
  }, [item.title, item.url, isEditing]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  if (isEditing) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="rounded-card border-2 border-ink bg-card p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label="Geser urutan link"
              className="inline-flex h-[44px] w-[32px] cursor-grab items-center justify-center text-grip"
            >
              <GripVertical size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <span className="text-[16px] font-bold text-ink">{item.title}</span>
          </div>
          <span className="text-[13px] font-semibold text-muted">
            {item.clickCount.toLocaleString("id-ID")} klik
          </span>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            await onSaveEdit(item.id, title, url);
            setSaving(false);
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label="Judul tombol"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            label="URL tujuan"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <div className="mt-1 flex items-center gap-2.5">
            <Button type="submit" variant="ink" isLoading={saving}>
              Simpan
            </Button>
            <Button type="button" variant="outline" onClick={onCancelEdit}>
              Batal
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 rounded-card border border-line bg-card py-2.5 pl-3 pr-2"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Geser urutan ${item.title}`}
          className="inline-flex h-[44px] w-[32px] shrink-0 cursor-grab items-center justify-center text-grip hover:text-ink"
        >
          <GripVertical size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onStartEdit(item)}
          className="min-w-0 flex-1 py-1 text-left"
        >
          <p
            className={`truncate text-[16px] font-bold ${
              item.isActive ? "text-ink" : "text-muted"
            }`}
          >
            {item.title}
          </p>
          <p className="truncate text-[14px] text-muted">{item.url}</p>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span className="hidden px-2 text-[13px] font-semibold text-muted sm:inline">
          {item.isActive ? `${item.clickCount.toLocaleString("id-ID")} klik` : "Nonaktif"}
        </span>
        <Switch
          checked={item.isActive}
          onCheckedChange={(next) => onToggle(item.id, next)}
          label={`Aktifkan link ${item.title}`}
        />
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={`Hapus link ${item.title}`}
          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-muted hover:bg-danger-bg hover:text-danger"
        >
          <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function LinksEditor({ initialLinks, user, theme }: LinksEditorProps) {
  const [links, setLinks] = React.useState<DashboardLinkItem[]>(initialLinks);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newUrl, setNewUrl] = React.useState("");
  const [submittingNew, setSubmittingNew] = React.useState(false);
  const [error, setError] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const shortDisplay = getShortUrlDisplay(user.username);

  const handleCopyProfile = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/${user.username}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmittingNew(true);
    try {
      const res = await fetch("/api/page/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, url: newUrl }),
      });
      const data = (await res.json()) as {
        link?: DashboardLinkItem;
        error?: string;
      };
      if (!res.ok || !data.link) {
        setError(data.error || "Gagal menambah link.");
        return;
      }
      setLinks((prev) => [...prev, data.link!]);
      setNewTitle("");
      setNewUrl("");
      setAdding(false);
    } catch {
      setError("Terjadi kesalahan saat menambah link.");
    } finally {
      setSubmittingNew(false);
    }
  };

  const handleSaveEdit = async (id: string, title: string, url: string) => {
    setError("");
    const res = await fetch(`/api/page/links/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, url }),
    });
    const data = (await res.json()) as { link?: DashboardLinkItem; error?: string };
    if (!res.ok || !data.link) {
      setError(data.error || "Gagal memperbarui link.");
      return;
    }
    setLinks((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, title: data.link!.title, url: data.link!.url } : l
      )
    );
    setEditingId(null);
  };

  const handleToggle = async (id: string, next: boolean) => {
    setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, isActive: next } : l)));
    const res = await fetch(`/api/page/links/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: next }),
    });
    if (!res.ok) {
      setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, isActive: !next } : l)));
    }
  };

  const handleDelete = async (id: string) => {
    const backup = links;
    setLinks((prev) => prev.filter((l) => l.id !== id));
    const res = await fetch(`/api/page/links/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setLinks(backup);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = links.findIndex((i) => i.id === active.id);
    const newIndex = links.findIndex((i) => i.id === over.id);
    const reordered = arrayMove(links, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      position: idx,
    }));

    setLinks(reordered);

    await fetch("/api/page/links/reorder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((i) => i.id) }),
    });
  };

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      {/* Kolom editor */}
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink">
            Link Saya
          </h1>

          <div className="inline-flex items-center gap-1 rounded-btn border border-line bg-card py-0.5 pl-3.5 pr-1">
            <span className="text-[14px] font-bold text-ink">{shortDisplay}</span>
            <button
              type="button"
              onClick={handleCopyProfile}
              aria-label="Salin URL halaman bio"
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-ink hover:bg-paper"
            >
              {copied ? (
                <Check size={18} strokeWidth={2} className="text-success" aria-hidden="true" />
              ) : (
                <Copy size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="button"
          variant="lime"
          size="lg"
          onClick={() => setAdding((prev) => !prev)}
          className="w-full"
        >
          <Plus size={20} strokeWidth={2.2} aria-hidden="true" />
          Tambah link baru
        </Button>

        {adding ? (
          <form
            onSubmit={handleAddLink}
            className="flex flex-col gap-3 rounded-card border-2 border-ink bg-card p-4"
          >
            <Input
              label="Judul tombol"
              placeholder="Contoh: Katalog Desember"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <Input
              label="URL tujuan"
              type="url"
              placeholder="https://tokorani.com/katalog"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              required
            />
            <div className="mt-1 flex items-center gap-2.5">
              <Button type="submit" variant="ink" isLoading={submittingNew}>
                Simpan link
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAdding(false);
                  setError("");
                }}
              >
                Batal
              </Button>
            </div>
          </form>
        ) : null}

        {error ? (
          <p
            className="rounded-btn bg-danger-bg px-4 py-3 text-[13px] font-semibold text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {links.length === 0 ? (
          <div className="rounded-card border border-line bg-card p-8 text-center">
            <p className="text-[16px] font-bold text-ink">Belum ada link</p>
            <p className="mt-1 text-[14px] text-muted">
              Klik tombol &ldquo;Tambah link baru&rdquo; untuk mulai mengisi halaman biomu.
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={links.map((l) => l.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-3">
                {links.map((item) => (
                  <SortableLinkCard
                    key={item.id}
                    item={item}
                    isEditing={editingId === item.id}
                    onStartEdit={(i) => setEditingId(i.id)}
                    onCancelEdit={() => setEditingId(null)}
                    onSaveEdit={handleSaveEdit}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Kolom pratinjau langsung */}
      <aside className="flex w-full shrink-0 flex-col items-center gap-3 lg:w-[300px]">
        <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">
          Pratinjau Langsung
        </p>
        <PhonePreview
          name={user.name}
          username={user.username}
          bio={user.bio}
          avatarUrl={user.avatarUrl}
          socialLinks={user.socialLinks}
          links={links}
          theme={theme}
          hideBranding={user.hideBranding}
        />
        <Link
          href={`/${user.username}`}
          target="_blank"
          className="inline-flex min-h-[44px] items-center text-[14px] font-bold text-link-blue hover:text-link-blue-hover"
        >
          Buka halaman bio lengkap
        </Link>
      </aside>
    </div>
  );
}
