"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Breadcrumb from "@/components/Breadcrumb";
import { Loader2, KeyRound, ShieldCheck } from "lucide-react";

export default function EditPermissionPage() {
  const router = useRouter();
  const params = useParams();
  const permId = params.id as string;

  const [action, setAction] = useState("");
  const [module, setModule] = useState("");
  const [customModule, setCustomModule] = useState("");
  const [description, setDescription] = useState("");
  const [existingModules, setExistingModules] = useState<string[]>([]);
  const [usedByRoles, setUsedByRoles] = useState<any[]>([]);
  const [isSystem, setIsSystem] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const SYSTEM_PERMISSIONS = [
    'VIEW_USERS','CREATE_USERS','EDIT_USERS','DELETE_USERS',
    'VIEW_ROLES','CREATE_ROLES','EDIT_ROLES','DELETE_ROLES',
    'VIEW_PERMISSIONS','CREATE_PERMISSIONS','EDIT_PERMISSIONS','DELETE_PERMISSIONS',
    'VIEW_RECYCLE_BIN','RESTORE_RECORDS','PERMANENT_DELETE',
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [permRes, modulesRes] = await Promise.all([
          api.get(`/permissions/${permId}`),
          api.get("/permissions/modules"),
        ]);
        const perm = permRes.data;
        setAction(perm.action);
        setModule(perm.module);
        setDescription(perm.description || "");
        setUsedByRoles(perm.roles || []);
        setIsSystem(SYSTEM_PERMISSIONS.includes(perm.action));
        setExistingModules(modulesRes.data);
      } catch {
        toast.error("Failed to load permission");
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, [permId]);

  const effectiveModule = module === "__custom__" ? customModule : module;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveModule.trim()) { toast.error("Module is required"); return; }

    setLoading(true);
    try {
      await api.patch(`/permissions/${permId}`, {
        ...(!isSystem && { action: action.trim() }),
        module: effectiveModule.trim(),
        description: description.trim() || undefined,
      });
      toast.success("Permission updated successfully!");
      router.push("/permissions");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update permission");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb
        title="Edit Permission"
        items={[{ label: "Permissions", href: "/permissions" }, { label: "Edit Permission" }]}
      />

      {isSystem && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm flex items-center gap-2">
          <ShieldCheck size={16} />
          This is a system permission. Its action name cannot be changed, but you can update the module and description.
        </div>
      )}

      {usedByRoles.length > 0 && (
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-sm">
          <p className="font-medium mb-1">Used by {usedByRoles.length} role(s):</p>
          <div className="flex flex-wrap gap-1">
            {usedByRoles.map((r: any) => (
              <span key={r.id} className="px-2 py-0.5 bg-blue-100 rounded-full text-xs font-medium">{r.name}</span>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <KeyRound size={18} className="text-primary" />
            <h3 className="text-base font-semibold text-gray-800">Permission Details</h3>
          </div>

          {/* Action */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Action Name</label>
            <input
              type="text"
              value={action}
              onChange={e => setAction(e.target.value)}
              disabled={isSystem}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none font-mono disabled:bg-gray-50 disabled:text-gray-400"
            />
            {isSystem && <p className="text-xs text-amber-600 mt-1">System permission — action name is locked</p>}
          </div>

          {/* Module */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Module <span className="text-red-500">*</span></label>
            <select
              value={existingModules.includes(module) ? module : (module ? "__custom__" : "")}
              onChange={e => setModule(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="">— Select a module —</option>
              {existingModules.map(m => <option key={m} value={m}>{m}</option>)}
              <option value="__custom__">+ Create new module...</option>
            </select>

            {module === "__custom__" && (
              <input
                type="text"
                value={customModule}
                onChange={e => setCustomModule(e.target.value)}
                placeholder="New module name"
                className="w-full mt-2 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What does this permission allow?"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pb-8">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => router.push("/permissions")}>
            Cancel
          </Button>
          <Button type="submit" className="rounded-xl px-6" disabled={loading}>
            {loading ? <><Loader2 size={16} className="animate-spin mr-2" />Saving...</> : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
