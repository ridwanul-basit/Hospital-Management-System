"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Breadcrumb from "@/components/Breadcrumb";
import { ShieldCheck, Loader2, ChevronDown, ChevronRight } from "lucide-react";

interface Permission {
  id: string;
  action: string;
  module: string;
  description?: string;
}

type GroupedPermissions = Record<string, Permission[]>;

export default function EditRolePage() {
  const router = useRouter();
  const params = useParams();
  const roleId = params.id as string;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupedPermissions, setGroupedPermissions] = useState<GroupedPermissions>({});
  const [selectedPermIds, setSelectedPermIds] = useState<Set<string>>(new Set());
  const [collapsedModules, setCollapsedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roleRes, permsRes] = await Promise.all([
          api.get(`/roles/${roleId}`),
          api.get("/roles/permissions"),
        ]);
        const role = roleRes.data;
        setName(role.name);
        setDescription(role.description || "");
        setGroupedPermissions(permsRes.data);
        setSelectedPermIds(new Set(role.permissions.map((p: Permission) => p.id)));
        setIsSuperAdmin(role.name === "SUPER_ADMIN");
      } catch {
        toast.error("Failed to load role data");
      } finally {
        setFetchingData(false);
      }
    };
    fetchData();
  }, [roleId]);

  const togglePermission = (id: string) => {
    const next = new Set(selectedPermIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedPermIds(next);
  };

  const toggleModule = (module: string) => {
    const modulePerms = groupedPermissions[module] || [];
    const allSelected = modulePerms.every(p => selectedPermIds.has(p.id));
    const next = new Set(selectedPermIds);
    if (allSelected) {
      modulePerms.forEach(p => next.delete(p.id));
    } else {
      modulePerms.forEach(p => next.add(p.id));
    }
    setSelectedPermIds(next);
  };

  const toggleCollapse = (module: string) => {
    const next = new Set(collapsedModules);
    if (next.has(module)) next.delete(module);
    else next.add(module);
    setCollapsedModules(next);
  };

  const selectAll = () => {
    const allIds = Object.values(groupedPermissions).flat().map(p => p.id);
    setSelectedPermIds(new Set(allIds));
  };

  const clearAll = () => setSelectedPermIds(new Set());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPermIds.size === 0) { toast.error("Please select at least one permission"); return; }

    setLoading(true);
    try {
      await api.patch(`/roles/${roleId}`, {
        description: description.trim() || undefined,
        permissionIds: Array.from(selectedPermIds),
      });
      toast.success("Role updated successfully!");
      router.push("/roles");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update role");
    } finally {
      setLoading(false);
    }
  };

  if (fetchingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb
        title="Edit Role"
        items={[{ label: "Role Management", href: "/roles" }, { label: "Edit Role" }]}
      />

      {isSuperAdmin && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm flex items-center gap-2">
          <ShieldCheck size={16} />
          The SUPER_ADMIN role name cannot be changed. You can still update its description and permissions.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 max-w-4xl space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h3 className="text-base font-semibold text-gray-800">Role Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
              <input
                type="text"
                value={name}
                disabled={isSuperAdmin}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of this role"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Permissions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-primary" />
              <h3 className="text-base font-semibold text-gray-800">Permissions</h3>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                {selectedPermIds.size} selected
              </span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={selectAll} className="text-xs text-primary hover:underline font-medium">
                Select All
              </button>
              <span className="text-gray-300">|</span>
              <button type="button" onClick={clearAll} className="text-xs text-gray-500 hover:underline">
                Clear All
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(groupedPermissions).map(([module, perms]) => {
              const allSelected = perms.every(p => selectedPermIds.has(p.id));
              const someSelected = perms.some(p => selectedPermIds.has(p.id)) && !allSelected;
              const isCollapsed = collapsedModules.has(module);

              return (
                <div key={module} className="border border-gray-100 rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between bg-gray-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                        checked={allSelected}
                        ref={(el) => { if (el) el.indeterminate = someSelected; }}
                        onChange={() => toggleModule(module)}
                      />
                      <span className="text-sm font-semibold text-gray-700">{module}</span>
                      <span className="text-xs text-gray-400 bg-white border border-gray-200 px-1.5 py-0.5 rounded-full">
                        {perms.filter(p => selectedPermIds.has(p.id)).length}/{perms.length}
                      </span>
                    </div>
                    <button type="button" onClick={() => toggleCollapse(module)} className="text-gray-400 hover:text-gray-600">
                      {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 divide-y divide-gray-50">
                      {perms.map((perm) => (
                        <label key={perm.id} className="flex items-start gap-3 px-4 py-3 hover:bg-blue-50/50 cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            className="w-4 h-4 mt-0.5 rounded border-gray-300 cursor-pointer flex-shrink-0"
                            checked={selectedPermIds.has(perm.id)}
                            onChange={() => togglePermission(perm.id)}
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-800">{perm.action}</p>
                            {perm.description && (
                              <p className="text-xs text-gray-500 mt-0.5">{perm.description}</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pb-8">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => router.push("/roles")}>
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
