"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import { Button } from "@/components/ui/button";
import { RotateCcw, Loader2, Trash2, Download } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";
import Breadcrumb from "@/components/Breadcrumb";

export default function RecycleBinPage() {
  const [module, setModule] = useState("User");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isMounted, setIsMounted] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [recordsToDelete, setRecordsToDelete] = useState<string[]>([]);

  const handleExport = () => {
    const rowsToExport = selectedIds.size > 0 
      ? data.filter(r => selectedIds.has(r.id))
      : data;

    const headers = ["Name", "Email", "Reason", "Deleted At"];
    const csvContent = [
      headers.join(","),
      ...rowsToExport.map(r => `${r.name},${r.email},${r.reason},${new Date(r.deletedAt).toLocaleString().replace(/,/g, "")}`)
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `recycle_bin_${module}_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    toast.success("Export successful!");
  };

  useEffect(() => {
    setIsMounted(true);
    fetchDeletedRecords();
  }, [module]);

  const fetchDeletedRecords = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/recycle-bin/${module}`);
      // Backend now returns a `label` field for all modules
      const transformed = response.data.map((r: any) => ({
        id: r.id,
        name: r.label || r.name || r.email || "Unknown",
        email: r.email || "—",
        reason: r.deleteReason,
        deletedAt: r.deletedAt,
      }));
      setData(transformed);
    } catch (error) {
      toast.error("Failed to fetch deleted records");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === data.length && data.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map((r: any) => r.id)));
    }
  };

  const handleRestore = async (ids: string[]) => {
    try {
      if (ids.length === 1) {
        await api.post(`/recycle-bin/restore/${module}/${ids[0]}`);
      } else {
        await api.post(`/recycle-bin/bulk-restore/${module}`, { ids });
      }
      toast.success("Record(s) restored successfully!");
      setSelectedIds(new Set());
      fetchDeletedRecords();
    } catch (error) {
      toast.error("Failed to restore record(s)");
    }
  };

  const handlePermanentDelete = async () => {
    try {
      if (recordsToDelete.length === 1) {
        await api.delete(`/recycle-bin/hard-delete/${module}/${recordsToDelete[0]}`);
      } else {
        await api.delete(`/recycle-bin/hard-delete-many/${module}`, {
          data: { ids: recordsToDelete }
        });
      }
      toast.success("Record(s) permanently deleted!");
      setDeleteConfirmOpen(false);
      setRecordsToDelete([]);
      setSelectedIds(new Set());
      fetchDeletedRecords();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete record(s) permanently");
    }
  };

  const columns = useMemo(
    () => [
      {
        id: "selection",
        header: "Select", // Added to fix menu crash
        Header: () => (
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
            checked={data.length > 0 && selectedIds.size === data.length}
            onChange={toggleSelectAll}
          />
        ),
        Cell: ({ row }: { row: any }) => (
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
            checked={selectedIds.has(row.original.id)}
            onChange={() => {
              const next = new Set(selectedIds);
              if (next.has(row.original.id)) next.delete(row.original.id);
              else next.add(row.original.id);
              setSelectedIds(next);
            }}
          />
        ),
        size: 40,
        enableColumnActions: false,
        enableHiding: false,
      },
      { accessorKey: "name", header: "Name", enableColumnActions: false },
      { accessorKey: "email", header: "Email", enableColumnActions: false },
      { accessorKey: "reason", header: "Delete Reason", enableColumnActions: false },
      { 
        accessorKey: "deletedAt", 
        header: "Deleted At",
        enableColumnActions: false,
        Cell: ({ cell }: any) => new Date(cell.getValue()).toLocaleString()
      },
    ],
    [data, selectedIds]
  );

  const table = useMaterialReactTable({
    columns,
    data,
    layoutMode: "grid",
    enableRowSelection: false,
    enableColumnActions: false,
    enableHiding: false, // Fix bugged MRT menu in React 19
    state: { isLoading: loading },
    enableRowActions: true,
    positionActionsColumn: "last",
    renderRowActions: ({ row }) => (
      <div className="flex items-center gap-4">
        <button onClick={() => handleRestore([row.original.id])} className="text-gray-500 hover:text-green-600">
          <RotateCcw size={18} />
        </button>
        <button onClick={() => { setRecordsToDelete([row.original.id]); setDeleteConfirmOpen(true); }} className="text-gray-500 hover:text-red-600">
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
          Export CSV {selectedIds.size > 0 ? `(${selectedIds.size})` : "(All)"}
        </Button>
        {selectedIds.size > 0 && (
          <>
            <Button variant="outline" size="sm" className="rounded-lg text-green-700 border-green-200" onClick={() => handleRestore(Array.from(selectedIds))}>
              Restore ({selectedIds.size})
            </Button>
            <Button variant="destructive" size="sm" className="rounded-lg" onClick={() => { setRecordsToDelete(Array.from(selectedIds)); setDeleteConfirmOpen(true); }}>
              Delete ({selectedIds.size})
            </Button>
          </>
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
    <div className="space-y-6">
      <Breadcrumb 
        title="Recycle Bin"
        items={[{ label: "Recycle Bin" }]} 
        rightSection={
          <select value={module} onChange={(e) => { setModule(e.target.value); setSelectedIds(new Set()); }} className="bg-white border rounded-xl px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="User">Users</option>
            <option value="Role">Roles</option>
            <option value="Permission">Permissions</option>
            <option value="Patient">Patients</option>
            <option value="Appointment">Appointments</option>
          </select>
        }
      />
      
      <div className="bg-white rounded-3xl p-2 border border-gray-50 shadow-sm relative overflow-hidden">
        {!isMounted ? (
          <div className="h-[400px] w-full animate-pulse bg-gray-50/50 rounded-2xl" />
        ) : (
          <MaterialReactTable table={table} />
        )}
      </div>

      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95">
            <h2 className="text-xl font-bold mb-2 text-gray-900">Permanent Delete</h2>
            <p className="text-sm text-gray-600 mb-6">This action cannot be undone. All associated data will be removed forever.</p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handlePermanentDelete}>Confirm Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
