import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { heading } from "@/components/visit-pieces";
import { whatsAppLink } from "@/lib/phone";
import { fullDate } from "@/lib/words";
import { CancelMoveIn } from "./answer";

/** The ready message after every answer. WhatsApp opens with it, and the owner sends it themselves. */
export function Tell({ name, message, phone }: { name: string; message: string; phone: string }) {
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>Tell {name}</h2>
      <p className="rounded-[15px] bg-page px-4 pt-3.5 pb-3 text-pretty text-[17px] leading-[23px] wrap-anywhere" data-message>
        {message}
      </p>
      <ButtonLink href={whatsAppLink(phone, message)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
        <Icon name="chat" /> Tell {name} on WhatsApp
      </ButtonLink>
      <p className="text-pretty text-[15px] leading-5 text-soft">WhatsApp opens with this message. You send it yourself.</p>
    </Card>
  );
}

type CancelProps = { tenancyId: string; applicationId: string | null; name: string; home: string; start: string; payment: "none" | "waiting" | "confirmed"; children?: ReactNode };

/** Until the move-in day, and only when nothing was paid. A payment that waits must be answered first. */
export function CancelBox({ tenancyId, applicationId, name, home, start, payment }: CancelProps) {
  return (
    <div>
      <h3 className="text-[17px] leading-[23px] font-semibold">Is {name} not coming?</h3>
      {payment === "confirmed" ? (
        <p className="text-pretty text-[15px] leading-5 text-soft">You confirmed a payment, so this move-in cannot be cancelled any more.</p>
      ) : payment === "waiting" ? (
        <p className="text-pretty text-[15px] leading-5 text-soft">A payment waits for your answer. Answer it first. If it was not received, you can cancel this move-in.</p>
      ) : (
        <>
          <p className="pb-3 text-pretty text-[15px] leading-5 text-soft">You can cancel until {fullDate(start)}, if nothing was paid.</p>
          <CancelMoveIn tenancyId={tenancyId} applicationId={applicationId} question={`${name} loses ${home}, and it is free again. This stays on record, and ${name} can see it.`} />
        </>
      )}
    </div>
  );
}
