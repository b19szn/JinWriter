"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createPlan } from "@/app/actions/billing-admin";
import { AdminForm, SubmitButton, buttonClass, inputClass } from "./actions-ui";

export default function NewPlanForm() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary")}>
        <Plus size={15} /> Add a plan
      </button>
    );
  }
  return (
    <AdminForm action={createPlan} onSuccess={() => setOpen(false)} className="flex flex-wrap items-center gap-2">
      <input name="name" required maxLength={40} autoFocus placeholder="Plan name, e.g. Team" className={`${inputClass} w-56`} />
      <SubmitButton>Add</SubmitButton>
      <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
        Cancel
      </button>
    </AdminForm>
  );
}
