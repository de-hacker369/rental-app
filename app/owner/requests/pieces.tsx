import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { heading } from "@/components/visit-pieces";
import { whatsAppLink } from "@/lib/phone";
import type { canCancel } from "@/lib/signing";
import { fullDate } from "@/lib/words";

/** The ready message after every answer. WhatsApp opens with it, and the owner sends it themselves. */
export function Tell({ name, message, phone, title = `Tell ${name}`, button = `Tell ${name} on WhatsApp`, look }: { name: string; message: string; phone: string; title?: string; button?: string; look?: "second" }) {
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{title}</h2>
      <p className="rounded-[15px] bg-page px-4 pt-3.5 pb-3 text-pretty text-[17px] leading-[23px] wrap-anywhere" data-message>
        {message}
      </p>
      <ButtonLink look={look} href={whatsAppLink(phone, message)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
        <Icon name="chat" /> {button}
      </ButtonLink>
      <p className="text-pretty text-[15px] leading-5 text-soft">WhatsApp opens with this message. You send it yourself.</p>
    </Card>
  );
}

type CancelProps = { tenancyId: string; name: string; start: string; can: ReturnType<typeof canCancel>; children?: ReactNode };

/** After both have signed: until and on the start day, and only when nothing was paid. */
export function CancelBox({ tenancyId, name, start, can }: CancelProps) {
  const words = {
    yes: `You can cancel until ${fullDate(start)}, if nothing was paid.`,
    waiting: "A payment waits for your answer. Answer it first. If it was not received, you can cancel this move-in.",
    paid: "You confirmed a payment, so this move-in cannot be cancelled any more.",
    late: "",
  };
  return (
    <div>
      <h3 className="text-[17px] leading-[23px] font-semibold">Is {name} not coming?</h3>
      <p className="text-pretty text-[15px] leading-5 text-soft">{words[can]}</p>
      {can === "yes" && (
        <ButtonLink look="second" href={`/owner/tenants/${tenancyId}/cancel`} className="mt-3">
          Cancel this move-in
        </ButtonLink>
      )}
    </div>
  );
}

/** A button with its own rule under it. */
export const Choice = ({ button, children }: { button: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col gap-2">
    {button}
    <p className="text-pretty text-[15px] leading-5 text-soft">{children}</p>
  </div>
);
