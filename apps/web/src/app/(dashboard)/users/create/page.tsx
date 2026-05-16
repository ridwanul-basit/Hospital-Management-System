import Breadcrumb from "@/components/Breadcrumb";
import UserForm from "@/components/UserForm";

export default function CreateUserPage() {
  return (
    <div className="space-y-6">
      <Breadcrumb 
        title="Add New User"
        items={[
          { label: "User Management", href: "/users" },
          { label: "Add New User" }
        ]} 
      />
      
      <UserForm />
    </div>
  );
}
