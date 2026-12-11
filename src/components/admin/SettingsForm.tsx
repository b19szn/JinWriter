"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Megaphone, UserPlus, Wrench } from "lucide-react";
import { saveSettings } from "@/app/actions/admin";
import { LIMITS, type AnnouncementTone, type SiteSettings } from "@/lib/settings-shared";
import { AdminForm, SubmitButton, inputClass } from "./actions-ui";
import { useKeepChecked } from "./useKeepChecked";

function Toggle({
  name,
  checked,
  onChange,
  label,
}: {
  name: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const ref = useKeepChecked(checked);
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input
        ref={ref}
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
        aria-label={label}
      />
      <span className="h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-ink-700 peer-focus-visible:ring-2 peer-focus-visible:ring-ink-300 peer-focus-visible:ring-offset-2" />
      <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </label>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  control,
  children,
  warn,
}: {
  icon: typeof Info;
  title: string;
  description: string;
  control: React.ReactNode;
  children?: React.ReactNode;
  warn?: boolean;
}) {
  return (
    <section
      className={`rounded-xl border bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-colors ${
        warn ? "border-amber-300" : "border-stone-200"
      }`}
    >
      <div className="flex items-start gap-4 p-5">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            warn ? "bg-amber-50 text-amber-700" : "bg-ink-50 text-ink-700"
          }`}
        >
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">{title}</h2>
          <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-stone-500">{description}</p>
        </div>
        {control}
      </div>
      {children && <div className="border-t border-stone-100 p-5">{children}</div>}
    </section>
  );
}

const TONES: { value: AnnouncementTone; label: string; icon: typeof Info; preview: string }[] = [
  { value: "info", label: "Info", icon: Info, preview: "border-ink-200 bg-ink-50 text-ink-900" },
  { value: "success", label: "Good news", icon: CheckCircle2, preview: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  { value: "warning", label: "Warning", icon: AlertTriangle, preview: "border-amber-200 bg-amber-50 text-amber-900" },
];

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [signups, setSignups] = useState(initial.signupsEnabled);
  const [mEnabled, setMEnabled] = useState(initial.maintenance.enabled);
  const [mMessage, setMMessage] = useState(initial.maintenance.message);
  const [aEnabled, setAEnabled] = useState(initial.announcement.enabled);
  const [aText, setAText] = useState(initial.announcement.text);
  const [aTone, setATone] = useState<AnnouncementTone>(initial.announcement.tone);

  // After a save, the page re-renders with the stored values: adopt them (they're normalised, e.g. trimmed).
  const [saved, setSaved] = useState(initial);
  if (JSON.stringify(saved) !== JSON.stringify(initial)) {
    setSaved(initial);
    setSignups(initial.signupsEnabled);
    setMEnabled(initial.maintenance.enabled);
    setMMessage(initial.maintenance.message);
    setAEnabled(initial.announcement.enabled);
    setAText(initial.announcement.text);
    setATone(initial.announcement.tone);
  }

  const dirty =
    signups !== initial.signupsEnabled ||
    mEnabled !== initial.maintenance.enabled ||
    mMessage.trim() !== initial.maintenance.message ||
    aEnabled !== initial.announcement.enabled ||
    aText.trim() !== initial.announcement.text ||
    aTone !== initial.announcement.tone;

  const tone = TONES.find((t) => t.value === aTone) ?? TONES[0];

  return (
    <AdminForm action={saveSettings} className="space-y-5">
      <Section
        icon={UserPlus}
        title="Allow new sign-ups"
        description={
          signups
            ? "Anyone can create an account."
            : "Closed: the sign-up page shows a notice and no new accounts can be created. Existing users can still sign in."
        }
        control={<Toggle name="signupsEnabled" checked={signups} onChange={setSignups} label="Allow new sign-ups" />}
        warn={!signups}
      />

      <Section
        icon={Wrench}
        title="Maintenance mode"
        description={
          mEnabled
            ? "On: signed-in users see the message below instead of the dashboard. Admins can still use everything."
            : "When on, regular users see a maintenance screen instead of the dashboard. Admins keep full access."
        }
        control={<Toggle name="maintenanceEnabled" checked={mEnabled} onChange={setMEnabled} label="Maintenance mode" />}
        warn={mEnabled}
      >
        <label className="block">
          <span className="mb-1.5 flex justify-between text-[0.78125rem] font-medium text-stone-700">
            Message shown to users
            <span className="font-normal tabular-nums text-stone-400">
              {mMessage.length}/{LIMITS.maintenanceMessage}
            </span>
          </span>
          <textarea
            name="maintenanceMessage"
            value={mMessage}
            onChange={(e) => setMMessage(e.target.value)}
            maxLength={LIMITS.maintenanceMessage}
            rows={3}
            className={`${inputClass} resize-y`}
          />
        </label>
      </Section>

      <Section
        icon={Megaphone}
        title="Announcement banner"
        description="A message across the top of the dashboard for every signed-in user. People can dismiss it; a new message shows again."
        control={
          <Toggle name="announcementEnabled" checked={aEnabled} onChange={setAEnabled} label="Show announcement" />
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 flex justify-between text-[0.78125rem] font-medium text-stone-700">
              Text
              <span className="font-normal tabular-nums text-stone-400">
                {aText.length}/{LIMITS.announcementText}
              </span>
            </span>
            <input
              name="announcementText"
              value={aText}
              onChange={(e) => setAText(e.target.value)}
              maxLength={LIMITS.announcementText}
              placeholder="e.g. New: the AI Detector now checks against Originality.ai"
              className={inputClass}
            />
          </label>

          <fieldset>
            <legend className="mb-1.5 text-[0.78125rem] font-medium text-stone-700">Style</legend>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <label
                  key={t.value}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[0.8125rem] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink-300 ${
                    aTone === t.value ? "border-ink-500 bg-ink-50 text-ink-800" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="announcementTone"
                    value={t.value}
                    checked={aTone === t.value}
                    onChange={() => setATone(t.value)}
                    className="sr-only"
                  />
                  <t.icon size={14} aria-hidden="true" />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="mb-1.5 text-[0.78125rem] font-medium text-stone-700">Preview</p>
            <div className={`flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[0.84375rem] ${tone.preview}`}>
              <tone.icon size={16} className="shrink-0" aria-hidden="true" />
              <span className={aText.trim() ? "" : "opacity-50"}>{aText.trim() || "Your announcement will appear here."}</span>
            </div>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t border-stone-200 bg-paper/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:bg-white/95">
        <p className="text-[0.78125rem] text-stone-500">{dirty ? "You have unsaved changes." : "All changes saved."}</p>
        <SubmitButton disabled={!dirty}>Save settings</SubmitButton>
      </div>
    </AdminForm>
  );
}
