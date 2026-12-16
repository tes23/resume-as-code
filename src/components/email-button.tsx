import * as React from "react";
import { DATA } from "@/data/resume";
import { openMail } from "@/lib/email";

// A button that opens the visitor's mail program. The address is decoded only on click,
// so it never appears in the HTML (see src/lib/email.ts).
export default function EmailButton({
  subject,
  children,
  ...props
}: { subject?: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type">) {
  if (!DATA.contact.emailCode) return null;
  return (
    <button type="button" onClick={() => openMail(DATA.contact.emailCode, subject)} {...props}>
      {children}
    </button>
  );
}
