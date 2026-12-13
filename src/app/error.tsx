"use client";

import { Button } from "@/components/ui/button";

export default function TrackerError() {
  return <section className="empty panel" role="alert">
    <p>Couldn’t load your tracker. Check your connection and try again.</p>
    <Button onClick={() => window.location.reload()}>Reload</Button>
  </section>;
}
