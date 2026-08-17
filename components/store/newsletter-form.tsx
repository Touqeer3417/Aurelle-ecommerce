"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeNewsletter } from "@/actions/newsletter.actions";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    const result = await subscribeNewsletter({ email });
    setPending(false);
    if (result.success) {
      setEmail("");
      toast.success("Thanks for subscribing!");
    } else {
      toast.error(result.error);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-sm">
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        aria-label="Email address"
        className="h-12 rounded-none border-r-0 bg-white/70 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
      />
      <Button
        type="submit"
        disabled={pending}
        className="h-12 shrink-0 rounded-none bg-foreground px-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-background transition-colors hover:bg-foreground/90"
      >
        {pending ? "..." : "Join"}
      </Button>
    </form>
  );
}