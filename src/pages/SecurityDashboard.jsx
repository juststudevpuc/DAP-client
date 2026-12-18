import { useState } from "react";
import { Card } from "@/components/ui/card";

export default function SecurityDashboard() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Security Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="p-4">
          <h2 className="text-lg font-semibold mb-2">System Status</h2>
          <p className="text-green-600 font-medium">All systems operational</p>
        </Card>
        <Card className="p-4">
          <h2 className="text-lg font-semibold mb-2">Active Alerts</h2>
          <p className="text-gray-600">No active security alerts</p>
        </Card>
        <Card className="p-4">
          <h2 className="text-lg font-semibold mb-2">Firewall Status</h2>
          <p className="text-blue-600 font-medium">Active</p>
        </Card>
      </div>
    </div>
  );
}