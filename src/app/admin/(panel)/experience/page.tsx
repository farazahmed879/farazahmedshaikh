"use client";

import CollectionManager from "@/components/admin/CollectionManager";
import { COLLECTIONS } from "@/components/admin/editorConfig";

export default function ExperienceAdmin() {
  return <CollectionManager collection="experiences" {...COLLECTIONS.experiences} />;
}
