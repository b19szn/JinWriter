"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { setPassword, updateProfile } from "@/app/actions/admin";
import { AdminForm, SubmitButton, inputClass } from "./actions-ui";

/** Name and email. Controlled, so a failed save keeps what the admin typed. */
export function ProfileForm({ userId, name, email }: { userId: string; name: string; email: string }) {
  const [n, setN] = useState(name);
  const [e, setE] = useState(email);
  const dirty = n.trim() !== name || e.trim().toLowerCase() !== email;

  return (
    <AdminForm action={updateProfile} fields={{ userId }} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[0.78125rem] font-medium text-stone-700">Name</span>
        <input name="name" value={n} onChange={(ev) => setN(ev.target.value)} required maxLength={80} className={inputClass} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[0.78125rem] font-medium text-stone-700">Email</span>
        <input
          name="email"
          type="email"
          value={e}
          onChange={(ev) => setE(ev.target.value)}
          required
          maxLength={254}
          className={inputClass}
        />
      </label>
      <div className="flex justify-end">
        <SubmitButton size="sm" disabled={!dirty}>
          Save profile
        </SubmitButton>
      </div>
    </AdminForm>
  );
}

/** Set a new password for someone who's locked out (there's no email reset yet). */
export function PasswordForm({ userId, isSelf }: { userId: string; isSelf: boolean }) {
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");

  return (
    <AdminForm
      action={setPassword}
      fields={{ userId }}
      className="space-y-3"
      onSuccess={() => setValue("")}
    >
      <p className="text-[0.78125rem] leading-relaxed text-stone-500">
        {isSelf
          ? "This is your own account: you'll be signed out and need the new password to sign back in."
          : "Share it with the user privately. They'll be signed out of every device."}
      </p>
      <label className="block">
        <span className="sr-only">New password</span>
        <span className="relative block">
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            minLength={8}
            maxLength={200}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="New password (8+ characters)"
            className={`${inputClass} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-stone-400 hover:text-stone-700"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </span>
      </label>
      <div className="flex justify-end">
        <SubmitButton size="sm" variant="secondary" disabled={value.length < 8}>
          Set password
        </SubmitButton>
      </div>
    </AdminForm>
  );
}
