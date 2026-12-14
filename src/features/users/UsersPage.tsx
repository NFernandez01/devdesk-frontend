
import { Users } from "lucide-react";

export default function UsersPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Users
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage the users who have access to DevDesk.
        </p>
      </div>

      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
          <Users size={24} className="text-blue-600" />
        </div>

        <h2 className="text-lg font-semibold text-slate-800">
          User management
        </h2>

        <p className="mt-2 max-w-md text-sm text-slate-500">
          This section will display and manage DevDesk users.
          User data will be connected to the API in a later step.
        </p>
      </div>
    </section>
  );
}
