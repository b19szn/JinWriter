"use client";

import { useEffect, useRef } from "react";

/**
 * React resets a <form> after its action runs, which puts controlled checkboxes back to
 * their first-render state in the DOM while React state still holds the new value. That
 * would both show the wrong toggle and submit the wrong value next time. This re-applies
 * the current state right after any reset of the checkbox's form.
 */
export function useKeepChecked(checked: boolean) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    const form = el?.form;
    if (!el || !form) return;
    el.checked = checked;
    const onReset = () => setTimeout(() => (el.checked = checked), 0);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [checked]);
  return ref;
}
