import Link from "next/link";
import { UserX } from "lucide-react";

export default function UserNotFound() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
        <UserX size={22} />
      </span>
      <h1 className="mt-5 text-[1.5rem] font-medium text-stone-900">User not found</h1>
      <p className="mt-2 text-[0.875rem] text-stone-500">This account may have been deleted.</p>
      <Link href="/admin/users" className="mt-6 text-[0.84375rem] font-medium text-ink-700 hover:underline">
        Back to all users
      </Link>
    </div>
  );
}
