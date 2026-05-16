"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import { Button } from "@/components/ui/button";
import { Trash2, Edit, Download } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import Breadcrumb from "@/components/Breadcrumb";
import { useRouter } from "next/navigation";

export default function UsersPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [usersToDelete, setUsersToDelete] = useState<string[]>([]);
  const [deleteReason, setDeleteReason] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [isMounted, setIsMounted] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Backend Search Effect with Debounce
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchUsers(globalFilter);
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [globalFilter]);

  const fetchUsers = async (search = "") => {
    setLoading(true);
    try {
      const response = await api.get(`/users${search ? `?search=${encodeURIComponent(search)}` : ""}`);
      setData(response.data);
    } catch (error) {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const rowsToExport = selectedUserIds.size > 0 
      ? data.filter(u => selectedUserIds.has(u.id))
      : data;

    const headers = ["First Name", "Last Name", "Email", "Role", "Status"];
    const csvContent = [
      headers.join(","),
      ...rowsToExport.map(u => `${u.firstName},${u.lastName},${u.email},${u.role?.name || "N/A"},${u.status}`)
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `users_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Export successful!");
  };

  const toggleSelectAll = () => {
    if (selectedUserIds.size === data.length && data.length > 0) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(data.map((u: any) => u.id)));
    }
  };

  const toggleSelectUser = (id: string) => {
    const next = new Set(selectedUserIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedUserIds(next);
  };

  const columns = useMemo(
    () => [
      {
        id: "selection",
        header: "Select",
        Header: () => (
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
            checked={data.length > 0 && selectedUserIds.size === data.length}
            onChange={toggleSelectAll}
          />
        ),
        Cell: ({ row }: { row: any }) => (
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
            checked={selectedUserIds.has(row.original.id)}
            onChange={() => toggleSelectUser(row.original.id)}
          />
        ),
        size: 40,
        enableColumnActions: false,
        enableHiding: false,
      },
      { accessorKey: "firstName", header: "First Name", enableColumnActions: false },
      { accessorKey: "lastName", header: "Last Name", enableColumnActions: false },
      { accessorKey: "email", header: "Email", enableColumnActions: false },
      { accessorKey: "role.name", header: "Role", enableColumnActions: false },
      { 
        accessorKey: "status", 
        header: "Status",
        enableColumnActions: false,
        Cell: ({ cell }: any) => (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
            cell.getValue() === "Active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
          }`}>
            {cell.getValue()}
          </span>
        )
      },
    ],
    [data, selectedUserIds]
  );

  const confirmDelete = async () => {
    if (!deleteReason) {
      toast.error("Reason is required!");
      return;
    }
    try {
      if (usersToDelete.length === 1) {
        await api.delete(`/users/${usersToDelete[0]}?type=SD&reason=${encodeURIComponent(deleteReason)}`);
      } else {
        await api.delete(`/users/bulk/delete?type=SD&reason=${encodeURIComponent(deleteReason)}`, {
          data: { ids: usersToDelete }
        });
      }
      toast.success(`${usersToDelete.length} user(s) deleted successfully`);
      setDeleteModalOpen(false);
      setDeleteReason("");
      setUsersToDelete([]);
      setSelectedUserIds(new Set());
      fetchUsers(globalFilter);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete user(s)");
    }
  };

  const table = useMaterialReactTable({
    columns,
    data,
    layoutMode: "grid",
    enableRowSelection: false,
    enableColumnActions: false,
    enableHiding: false,
    manualFiltering: true, // Handle filtering on backend
    onGlobalFilterChange: setGlobalFilter,
    state: { isLoading: loading, globalFilter },
    enableRowActions: true,
    positionActionsColumn: "last",
    renderRowActions: ({ row }) => (
      <div className="flex gap-2">
        <button onClick={() => router.push(`/users/edit/${row.original.id}`)} className="text-gray-500 hover:text-primary">
          <Edit size={18} />
        </button>
        <button onClick={() => { setUsersToDelete([row.original.id]); setDeleteModalOpen(true); }} className="text-gray-500 hover:text-red-500">
          <Trash2 size={18} />
        </button>
      </div>
    ),
    renderTopToolbarCustomActions: () => (
      <div className="flex gap-2 p-2">
        <Button
          variant="outline"
          size="sm"
          className="rounded-lg flex gap-2 border-gray-200 text-gray-600 hover:bg-gray-50"
          onClick={handleExport}
        >
          <Download size={16} />
          Export CSV {selectedUserIds.size > 0 ? `(${selectedUserIds.size})` : "(All)"}
        </Button>
        {selectedUserIds.size > 0 && (
          <Button
            variant="destructive"
            size="sm"
            className="rounded-lg flex gap-2"
            onClick={() => { setUsersToDelete(Array.from(selectedUserIds)); setDeleteModalOpen(true); }}
          >
            <Trash2 size={16} />
            Delete Selected ({selectedUserIds.size})
          </Button>
        )}
      </div>
    ),
    muiTablePaperProps: {
      elevation: 0,
      className: "rounded-2xl border border-gray-100 overflow-hidden",
    },
    muiTopToolbarProps: {
      className: "bg-gray-50",
    },
  });

  return (
    <div>
      <Breadcrumb 
        title="User Management"
        items={[{ label: "User Management" }]} 
        rightSection={
          <Button onClick={() => router.push("/users/create")} className="bg-primary text-white rounded-xl">
            + Add User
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
            <h2 className="text-xl font-bold mb-4">Delete Confirmation</h2>
            <p className="text-sm text-gray-600 mb-4">A reason is required for deletion log.</p>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-3 text-sm mb-4 focus:ring-1 focus:ring-primary focus:outline-none"
              rows={3}
              placeholder="Reason for deletion..."
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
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
