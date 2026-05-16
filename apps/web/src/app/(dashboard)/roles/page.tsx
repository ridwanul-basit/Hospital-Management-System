"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import { Button } from "@/components/ui/button";
import { Trash2, Edit, Download, Plus, ShieldCheck } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import Breadcrumb from "@/components/Breadcrumb";
import { useRouter } from "next/navigation";

export default function RolesPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [rolesToDelete, setRolesToDelete] = useState<string[]>([]);
  const [deleteReason, setDeleteReason] = useState("");
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => fetchRoles(globalFilter), 300);
    return () => clearTimeout(timeout);
  }, [globalFilter]);

  const fetchRoles = async (search = "") => {
    setLoading(true);
    try {
      const res = await api.get(`/roles${search ? `?search=${encodeURIComponent(search)}` : ""}`);
      setData(res.data);
    } catch {
      toast.error("Failed to fetch roles");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === data.length && data.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map((r) => r.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleExport = () => {
    const rows = selectedIds.size > 0 ? data.filter(r => selectedIds.has(r.id)) : data;
    const headers = ["Name", "Description", "Permissions", "Users"];
    const csv = [
      headers.join(","),
      ...rows.map(r => `${r.name},"${r.description || ""}","${r.permissions.map((p: any) => p.action).join("; ")}",${r._count?.users ?? 0}`)
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `roles_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Exported successfully!");
  };

  const confirmDelete = async () => {
    if (!deleteReason) { toast.error("Reason is required!"); return; }
    try {
      if (rolesToDelete.length === 1) {
        await api.delete(`/roles/${rolesToDelete[0]}?reason=${encodeURIComponent(deleteReason)}`);
      } else {
        await api.delete(`/roles/bulk/delete?reason=${encodeURIComponent(deleteReason)}`, { data: { ids: rolesToDelete } });
      }
      toast.success(`${rolesToDelete.length} role(s) moved to Recycle Bin`);
      setDeleteModalOpen(false);
      setDeleteReason("");
      setRolesToDelete([]);
      setSelectedIds(new Set());
      fetchRoles(globalFilter);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete role(s)");
    }
  };

  const columns = useMemo(() => [
    {
      id: "selection",
      header: "Select",
      Header: () => (
        <input type="checkbox" className="w-4 h-4 rounded border-gray-300 cursor-pointer"
          checked={data.length > 0 && selectedIds.size === data.length}
          onChange={toggleSelectAll}
        />
      ),
      Cell: ({ row }: { row: any }) => (
        <input type="checkbox" className="w-4 h-4 rounded border-gray-300 cursor-pointer"
          checked={selectedIds.has(row.original.id)}
          onChange={() => toggleSelect(row.original.id)}
        />
      ),
      size: 40, enableColumnActions: false, enableHiding: false,
    },
    { accessorKey: "name", header: "Role Name", enableColumnActions: false },
    { accessorKey: "description", header: "Description", enableColumnActions: false,
      Cell: ({ cell }: any) => cell.getValue() || <span className="text-gray-400 italic">No description</span>
    },
    {
      id: "permissions",
      header: "Permissions",
      enableColumnActions: false,
      Cell: ({ row }: { row: any }) => {
        const perms: any[] = row.original.permissions || [];
        if (perms.length === 0) return <span className="text-gray-400 italic text-xs">No permissions</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {perms.slice(0, 3).map((p: any) => (
              <span key={p.id} className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">{p.action}</span>
            ))}
            {perms.length > 3 && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">+{perms.length - 3} more</span>
            )}
          </div>
        );
      }
    },
    {
      id: "users",
      header: "Users",
      enableColumnActions: false,
      Cell: ({ row }: { row: any }) => (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700">
          {row.original._count?.users ?? 0} user(s)
        </span>
      )
    },
  ], [data, selectedIds]);

  const table = useMaterialReactTable({
    columns,
    data,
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
      const isSuperAdmin = row.original.name === "SUPER_ADMIN";
      const hasUsers = (row.original._count?.users ?? 0) > 0;
      const canDelete = !isSuperAdmin && !hasUsers;
      const deleteTitle = isSuperAdmin 
        ? "SUPER_ADMIN cannot be deleted"
        : hasUsers 
        ? `Cannot delete — ${row.original._count?.users} user(s) assigned`
        : "Delete role";

      return (
        <div className="flex gap-2">
          <button onClick={() => router.push(`/roles/edit/${row.original.id}`)}
            className="text-gray-500 hover:text-primary transition-colors" title="Edit Role">
            <Edit size={18} />
          </button>
          <button
            onClick={() => {
              if (!canDelete) return;
              setRolesToDelete([row.original.id]);
              setDeleteModalOpen(true);
            }}
            className={`transition-colors ${canDelete ? "text-gray-500 hover:text-red-500 cursor-pointer" : "text-gray-200 cursor-not-allowed"}`}
            title={deleteTitle}
          >
            <Trash2 size={18} />
          </button>
        </div>
      );
    },
    renderTopToolbarCustomActions: () => (
      <div className="flex gap-2 p-2 flex-wrap">
        <Button variant="outline" size="sm" className="rounded-lg flex gap-2 text-gray-600" onClick={handleExport}>
          <Download size={16} /> Export CSV {selectedIds.size > 0 ? `(${selectedIds.size})` : "(All)"}
        </Button>
        {selectedIds.size > 0 && (
          <Button variant="destructive" size="sm" className="rounded-lg flex gap-2"
            onClick={() => { setRolesToDelete(Array.from(selectedIds)); setDeleteModalOpen(true); }}>
            <Trash2 size={16} /> Delete Selected ({selectedIds.size})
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
        title="Role Management"
        items={[{ label: "Role Management" }]}
        rightSection={
          <Button onClick={() => router.push("/roles/create")} className="bg-primary text-white rounded-xl flex gap-2">
            <Plus size={16} /> Create Role
          </Button>
        }
      />
      <div className="mt-4">
        {!isMounted ? (
          <div className="bg-white rounded-2xl h-[400px] w-full animate-pulse border border-gray-100" />
        ) : (
          <MaterialReactTable table={table} />
        )}
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-in zoom-in-95">
            <h2 className="text-xl font-bold mb-2">Delete Role(s)</h2>
            <p className="text-sm text-gray-600 mb-4">Note: Roles assigned to users cannot be deleted.</p>
            <textarea className="w-full border border-gray-300 rounded-lg p-3 text-sm mb-4 focus:ring-1 focus:ring-primary focus:outline-none"
              rows={3} placeholder="Reason for deletion..." value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
