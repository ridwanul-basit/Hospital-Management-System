"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Breadcrumb from "@/components/Breadcrumb";
import { Loader2, KeyRound } from "lucide-react";

export default function CreatePermissionPage() {
  const router = useRouter();
  const [action, setAction] = useState("");
  const [module, setModule] = useState("");
  const [customModule, setCustomModule] = useState("");
  const [description, setDescription] = useState("");
  const [existingModules, setExistingModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/permissions/modules")
      .then(res => setExistingModules(res.data))
      .catch(() => {});
  }, []);

  const effectiveModule = module === "__custom__" ? customModule : module;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!action.trim()) { toast.error("Action name is required"); return; }
    if (!effectiveModule.trim()) { toast.error("Module is required"); return; }

    setLoading(true);
    try {
      await api.post("/permissions", {
        action: action.trim(),
        module: effectiveModule.trim(),
        description: description.trim() || undefined,
      });
      toast.success("Permission created successfully!");
      router.push("/permissions");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create permission");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Breadcrumb
        title="Add Permission"
        items={[{ label: "Permissions", href: "/permissions" }, { label: "Add Permission" }]}
      />

      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <KeyRound size={18} className="text-primary" />
            <h3 className="text-base font-semibold text-gray-800">Permission Details</h3>
          </div>

          {/* Action */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={action}
              onChange={e => setAction(e.target.value)}
              placeholder="e.g., VIEW_REPORTS, EXPORT_DATA"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none font-mono"
            />
            <p className="text-xs text-gray-400 mt-1">Will be saved as UPPERCASE_WITH_UNDERSCORES</p>
          </div>

          {/* Module */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Module <span className="text-red-500">*</span>
            </label>
            <select
              value={module}
              onChange={e => setModule(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="">— Select a module —</option>
              {existingModules.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value="__custom__">+ Create new module...</option>
            </select>

            {module === "__custom__" && (
              <input
                type="text"
                value={customModule}
                onChange={e => setCustomModule(e.target.value)}
                placeholder="New module name (e.g., Reports)"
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

          {/* Preview */}
          {(action || effectiveModule) && (
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <p className="text-xs text-gray-500 font-medium mb-2">Preview</p>
              <div className="flex flex-wrap gap-2 items-center">
                {effectiveModule && (
                  <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    {effectiveModule}
                  </span>
                )}
                {action && (
                  <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-md">
                    {action.toUpperCase().replace(/\s+/g, "_")}
                  </span>
                )}
                {description && <span className="text-xs text-gray-500">— {description}</span>}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pb-8">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => router.push("/permissions")}>
            Cancel
          </Button>
          <Button type="submit" className="rounded-xl px-6" disabled={loading}>
            {loading ? <><Loader2 size={16} className="animate-spin mr-2" />Creating...</> : "Create Permission"}
          </Button>
        </div>
      </form>
    </div>
  );
}
