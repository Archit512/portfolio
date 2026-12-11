"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Old links looked like /?project=<slug>; send them to the project page. */
export function LegacyProjectRedirect({ slugs }: { slugs: string[] }) {
  const router = useRouter();

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("project");
    if (slug && slugs.includes(slug)) router.replace(`/projects/${slug}/`);
  }, [router, slugs]);

  return null;
}
