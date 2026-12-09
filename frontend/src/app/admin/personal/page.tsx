import type { Metadata } from "next"

import { PersonalAdmin } from "@/components/admin/personal-admin"

export const metadata: Metadata = {
  title: "Personal médico",
}

export default function PersonalAdminPage() {
  return <PersonalAdmin />
}
