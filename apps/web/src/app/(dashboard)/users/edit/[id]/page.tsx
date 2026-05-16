"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Breadcrumb from "@/components/Breadcrumb";
import UserForm from "@/components/UserForm";
import api from "@/lib/api";
import { Loader2 } from "lucide-react";

export default function EditUserPage() {
  const { id } = useParams();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      api.get(`/users/${id}`).then((res) => {
        setUser(res.data);
        setLoading(false);
      });
    }
  }, [id]);

  if (loading) {
    return (
      <div className="h-[400px] flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumb 
        title="Edit User"
        items={[
          { label: "User Management", href: "/users" },
          { label: "Edit User" }
        ]} 
      />
      
      <UserForm user={user} />
    </div>
  );
}
