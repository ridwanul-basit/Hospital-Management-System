"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import { Button } from "@/components/ui/button";
import { Trash2, Edit, Download, Plus, KeyRound } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import Breadcrumb from "@/components/Breadcrumb";
import { useRouter } from "next/navigation";

export default function PermissionsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string[]>([]);
  const [deleteReason, setDeleteReason] = useState("");
  const [rolesAffected, setRolesAffected] = useState(0);
  const router = useRouter();

  useEffect(() => { setIsMounted(true); }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchPermissions(globalFilter), 300);
    return () => clearTimeout(t);
  }, [globalFilter]);

  const fetchPermissions = async (search = "") => {
    setLoading(true);
    try {
      const res = await api.get(`/permissions${search ? `?search=${encodeURIComponent(search)}` : ""}`);
      setData(res.data.flat);
    } catch {
      toast.error("Failed to fetch permissions");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === data.length && data.length > 0) setSelectedIds(new Set());
    else setSelectedIds(new Set(data.map(p => p.id)));
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const handleExport = () => {
    const rows = selectedIds.size > 0 ? data.filter(p => selectedIds.has(p.id)) : data;
    const headers = ["Action", "Module", "Description", "Roles Using It"];
    const csv = [
      headers.join(","),
      ...rows.map(p => `${p.action},${p.module},"${p.description || ""}",${p._count?.roles ?? 0}`)
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `permissions_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Exported!");
  };

  const confirmDelete = async () => {
    if (!deleteReason.trim()) { toast.error("Reason is required!"); return; }
    try {
      if (toDelete.length === 1) {
        await api.delete(`/permissions/${toDelete[0]}?reason=${encodeURIComponent(deleteReason)}`);
      } else {
        await api.delete(`/permissions/bulk/delete?reason=${encodeURIComponent(deleteReason)}`, { data: { ids: toDelete } });
      }
      toast.success(`${toDelete.length} permission(s) moved to Recycle Bin`);
      setDeleteModalOpen(false);
      setDeleteReason("");
      setToDelete([]);
      setSelectedIds(new Set());
      fetchPermissions(globalFilter);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete permission(s)");
    }
  };

  const columns = useMemo(() => [
    {
      id: "selection",
      header: "Select",
      Header: () => (
        <input type="checkbox" className="w-4 h-4 rounded border-gray-300 cursor-pointer"
          checked={data.length > 0 && selectedIds.size === data.length}
          onChange={toggleSelectAll} />
      ),
      Cell: ({ row }: { row: any }) => (
        <input type="checkbox" className="w-4 h-4 rounded border-gray-300 cursor-pointer"
          checked={selectedIds.has(row.original.id)}
          onChange={() => toggleSelect(row.original.id)} />
      ),
      size: 40, enableColumnActions: false, enableHiding: false,
    },
    {
      accessorKey: "action",
      header: "Permission Action",
      enableColumnActions: false,
      Cell: ({ cell }: any) => (
        <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-md">
          {cell.getValue()}
        </span>
      ),
    },
    {
      accessorKey: "module",
      header: "Module",
      enableColumnActions: false,
      Cell: ({ cell }: any) => (
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
          {cell.getValue()}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      enableColumnActions: false,
      Cell: ({ cell }: any) => cell.getValue() || <span className="text-gray-400 italic text-xs">No description</span>,
    },
    {
      id: "rolesCount",
      header: "Used By",
      enableColumnActions: false,
      Cell: ({ row }: { row: any }) => {
        const count = row.original._count?.roles ?? 0;
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${count > 0 ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-400"}`}>
            {count} role(s)
          </span>
        );
      },
    },
  ], [data, selectedIds]);

  const table = useMaterialReactTable({
    columns, data,
    layoutMode: "grid",
    enableRowSelection: false,
    enableColumnActions: false,
    enableHiding: false,
    manualFiltering: true,
    onGlobalFilterChange: setGlobalFilter,
    state: { isLoading: loading, globalFilter },
    enableRowActions: true,
    positionActionsColumn: "last",
    renderRowActions: ({ row }) => {
      const usedByCount = row.original._count?.roles ?? 0;

      return (
        <div className="flex gap-2">
          <button onClick={() => router.push(`/permissions/edit/${row.original.id}`)}
            className="text-gray-500 hover:text-primary transition-colors" title="Edit">
            <Edit size={18} />
          </button>
          <button
            onClick={() => {
              setToDelete([row.original.id]);
              setRolesAffected(usedByCount);
              setDeleteModalOpen(true);
            }}
            className="text-gray-500 hover:text-red-500 cursor-pointer transition-colors"
            title={usedByCount > 0 ? `Will be removed from ${usedByCount} role(s)` : "Delete permission"}
          >
            <Trash2 size={18} />
          </button>
        </div>
      );
    },
    renderTopToolbarCustomActions: () => (
      <div className="flex gap-2 p-2 flex-wrap">
        <Button variant="outline" size="sm" className="rounded-lg flex gap-2 text-gray-600" onClick={handleExport}>
          <Download size={16} /> Export {selectedIds.size > 0 ? `(${selectedIds.size})` : "(All)"}
        </Button>
        {selectedIds.size > 0 && (
          <Button variant="destructive" size="sm" className="rounded-lg flex gap-2"
            onClick={() => {
              const affected = Array.from(selectedIds).reduce((sum, id) => {
                const p = data.find(d => d.id === id);
                return sum + (p?._count?.roles ?? 0);
              }, 0);
              setToDelete(Array.from(selectedIds));
              setRolesAffected(affected);
              setDeleteModalOpen(true);
            }}>
            <Trash2 size={16} /> Delete ({selectedIds.size})
          </Button>
        )}
      </div>
    ),
    muiTablePaperProps: { elevation: 0, className: "rounded-2xl border border-gray-100 overflow-hidden" },
    muiTopToolbarProps: { className: "bg-gray-50" },
  });

  return (
    <div>
      <Breadcrumb
        title="Permissions"
        items={[{ label: "Permissions" }]}
        rightSection={
          <Button onClick={() => router.push("/permissions/create")} className="bg-primary text-white rounded-xl flex gap-2">
            <Plus size={16} /> Add Permission
          </Button>
        }
      />

      {/* Module Stats */}
      <div className="mt-4 mb-4 flex flex-wrap gap-3">
        {Array.from(new Set(data.map(p => p.module))).sort().map(module => {
          const count = data.filter(p => p.module === module).length;
          return (
            <div key={module} className="bg-white rounded-xl px-4 py-2 border border-gray-100 shadow-sm flex items-center gap-2">
              <KeyRound size={14} className="text-primary" />
              <span className="text-sm font-medium text-gray-700">{module}</span>
              <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-1.5">{count}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-2">
        {!isMounted ? (
          <div className="bg-white rounded-2xl h-[400px] w-full animate-pulse border border-gray-100" />
        ) : (
          <MaterialReactTable table={table} />
        )}
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-in zoom-in-95">
            <h2 className="text-xl font-bold mb-2">Delete Permission(s)?</h2>
            {rolesAffected > 0 && (
              <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                ⚠️ This permission is assigned to <strong>{rolesAffected} role(s)</strong>. It will be removed from those roles after restore if needed.
              </div>
            )}
            <p className="text-sm text-gray-600 mb-3">This will move the permission(s) to the Recycle Bin. You can restore them later.</p>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-3 text-sm mb-4 focus:ring-1 focus:ring-primary focus:outline-none"
              rows={3}
              placeholder="Reason for deletion (required)..."
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeleteReason(""); }}>Cancel</Button>
              <Button variant="destructive" onClick={confirmDelete}>Move to Recycle Bin</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
