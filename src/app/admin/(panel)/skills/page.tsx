"use client";

import CollectionManager from "@/components/admin/CollectionManager";
import { COLLECTIONS } from "@/components/admin/editorConfig";

export default function SkillsAdmin() {
  return <CollectionManager collection="skills" {...COLLECTIONS.skills} />;
}
