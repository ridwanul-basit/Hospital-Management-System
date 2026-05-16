"use client";

import { Users, Activity, Bed, FileText } from "lucide-react";

export default function DashboardPage() {
  const stats = [
    { title: "Total Patients", value: "1,245", icon: Users, color: "bg-blue-100 text-blue-600" },
    { title: "Available Beds", value: "45", icon: Bed, color: "bg-green-100 text-green-600" },
    { title: "Appointments Today", value: "128", icon: Activity, color: "bg-purple-100 text-purple-600" },
    { title: "Pending Reports", value: "32", icon: FileText, color: "bg-yellow-100 text-yellow-600" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-white rounded-[20px] p-6 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center ${stat.color}`}>
                <Icon size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 p-6 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Recent Appointments</h2>
          <div className="h-64 flex items-center justify-center text-gray-400 bg-gray-50 rounded-xl">
            Chart or Table Placeholder
          </div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button className="w-full text-left px-4 py-3 bg-primary/10 text-primary font-medium rounded-xl hover:bg-primary/20 transition-colors">
              + New Admission
            </button>
            <button className="w-full text-left px-4 py-3 bg-gray-50 text-gray-700 font-medium rounded-xl hover:bg-gray-100 transition-colors">
              Book Appointment
            </button>
            <button className="w-full text-left px-4 py-3 bg-gray-50 text-gray-700 font-medium rounded-xl hover:bg-gray-100 transition-colors">
              Generate Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
