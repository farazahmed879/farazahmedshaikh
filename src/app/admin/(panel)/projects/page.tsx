"use client";

import CollectionManager from "@/components/admin/CollectionManager";
import { COLLECTIONS } from "@/components/admin/editorConfig";

export default function ProjectsAdmin() {
  return <CollectionManager collection="projects" {...COLLECTIONS.projects} />;
}
