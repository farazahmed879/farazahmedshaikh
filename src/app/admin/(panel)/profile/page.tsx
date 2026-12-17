"use client";

import { useEffect, useState } from "react";
import { Button, Card, PageHeader, Spinner, api, useToast } from "@/components/admin/ui";
import { FieldsForm } from "@/components/admin/fields";
import { PROFILE_GROUPS, cleanProfile, withPhotos } from "@/components/admin/editorConfig";
import type { Profile } from "@/lib/types";

const groups = Object.values(PROFILE_GROUPS);

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api<Profile>("/api/admin/profile")
      .then((p) => setProfile(withPhotos(p)))
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  async function save() {
    if (!profile) return;
    setSaving(true);
    try {
      const saved = await api<Profile>("/api/admin/profile", { method: "PUT", json: cleanProfile(profile) });
      setProfile(withPhotos(saved));
      toast("Profile saved — your site is updated");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  const saveBtn = (
    <Button onClick={save} disabled={saving || !profile}>
      {saving && <Spinner />} Save changes
    </Button>
  );

  return (
    <>
      <PageHeader eyebrow="Portfolio" title="Profile & sections" description="Hero, about, contact details, visibility and SEO." actions={saveBtn} />
      {!profile ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <Card key={g.title}>
              <div className="mb-5">
                <h2 className="font-display text-lg font-semibold">{g.title}</h2>
                <p className="text-sm text-white/45">{g.description}</p>
              </div>
              <FieldsForm fields={g.fields} value={profile} onChange={setProfile} />
            </Card>
          ))}
          <div className="sticky bottom-4 flex justify-end">{saveBtn}</div>
        </div>
      )}
    </>
  );
}
