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
    <form onSubmit={onSubmit} className="flex w-full max-w-sm gap-2">
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        aria-label="Email address"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Subscribing…" : "Subscribe"}
      </Button>
    </form>
  );
}
