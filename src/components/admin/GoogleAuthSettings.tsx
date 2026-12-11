"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { saveGoogleAuth } from "@/app/actions/google-admin";
import { AdminForm, SubmitButton, inputClass } from "./actions-ui";
import { Field, SecretField } from "./GatewaySettings";
import { Badge } from "./ui";

export interface GoogleAuthAdminView {
  enabled: boolean;
  clientId: string;
  clientSecret: { set: boolean; hint: string };
  /** Where the working configuration comes from right now. */
  source: "admin" | "env" | "none";
  origin: string;
  redirectUri: string;
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">{label}</span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-[0.8125rem] text-stone-800">{value}</code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 px-3 text-[0.78125rem] text-stone-700 hover:bg-stone-50"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export default function GoogleAuthSettings({ view }: { view: GoogleAuthAdminView }) {
  const [enabled, setEnabled] = useState(view.enabled);
  const [clientId, setClientId] = useState(view.clientId);
  const live = view.enabled && view.source !== "none";

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <AdminForm action={saveGoogleAuth} fields={{ enabled: enabled ? "1" : "0", clientId }}>
        <div className="flex flex-wrap items-start gap-3 border-b border-stone-100 p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">Google sign-in</h2>
              <Badge tone={live ? "green" : "neutral"}>{live ? "On" : "Off"}</Badge>
              {view.source === "env" && <Badge tone="neutral">Using environment variables</Badge>}
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-stone-500">
              Adds &ldquo;Continue with Google&rdquo; to the sign-in and sign-up pages. New Google users get an account automatically
              (when sign-ups are allowed). If someone already has an account with the same email, Google signs them into it.
            </p>
          </div>
          <label className="relative inline-flex shrink-0 cursor-pointer items-center">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="peer sr-only" aria-label="Turn on Google sign-in" />
            <span className="h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-ink-700 peer-focus-visible:ring-2 peer-focus-visible:ring-ink-300 peer-focus-visible:ring-offset-2" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </label>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-lg bg-stone-50 p-4 text-[0.78125rem] leading-relaxed text-stone-600">
            <p className="font-medium text-stone-800">Set up in Google Cloud Console</p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4">
              <li>APIs &amp; Services → OAuth consent screen: set it up (External) and publish the app.</li>
              <li>APIs &amp; Services → Credentials → Create credentials → OAuth client ID → Web application.</li>
              <li>Add the JavaScript origin and redirect URI below, exactly as shown.</li>
              <li>Paste the Client ID and Client secret here, turn the switch on and save.</li>
            </ol>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <CopyRow label="Authorized JavaScript origin" value={view.origin} />
            <CopyRow label="Authorized redirect URI" value={view.redirectUri} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Client ID" hint="Ends with .apps.googleusercontent.com">
              <input
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="1234567890-abc123.apps.googleusercontent.com"
                className={inputClass}
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
            <SecretField name="clientSecret" label="Client secret" state={view.clientSecret} placeholder="GOCSPX-…" hint="Stored encrypted. Never shown again after saving." />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          <SubmitButton>Save Google sign-in</SubmitButton>
        </div>
      </AdminForm>
    </section>
  );
}
