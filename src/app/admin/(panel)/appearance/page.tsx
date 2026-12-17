"use client";

import { useEffect, useState } from "react";
import { Button, PageHeader, Spinner, api, useToast } from "@/components/admin/ui";
import AppearanceForm, { HEX } from "@/components/admin/AppearanceForm";
import { defaultSettings, type SiteSettings } from "@/lib/settings";

export default function AppearancePage() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api<SiteSettings>("/api/admin/settings")
      .then(setS)
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  async function save() {
    if (!s) return;
    if (!HEX.test(s.accent)) return toast("Highlight colour must be a hex code like #ffb020", "error");
    setSaving(true);
    try {
      setS(await api<SiteSettings>("/api/admin/settings", { method: "PUT", json: s }));
      toast("Appearance saved — your site is updated");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  const actions = (
    <>
      <Button variant="ghost" onClick={() => setS({ ...defaultSettings })} disabled={!s || saving} title="Puts every setting back to how the site shipped (not saved until you press Save)">
        Reset to defaults
      </Button>
      <Button onClick={save} disabled={saving || !s}>
        {saving && <Spinner />} Save changes
      </Button>
    </>
  );

  return (
    <>
      <PageHeader eyebrow="Whole site" title="Appearance & motion" description="Colours, slider speeds and animations for the portfolio and story pages." actions={actions} />
      {!s ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-6">
          <AppearanceForm value={s} onChange={setS} />
          <div className="sticky bottom-4 flex justify-end gap-2">{actions}</div>
        </div>
      )}
    </>
  );
}
