import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { heading } from "@/components/visit-pieces";
import { whatsAppLink } from "@/lib/phone";
import type { canCancel } from "@/lib/signing";
import type { Words } from "@/lib/speak";

/** The ready message after every answer. WhatsApp opens with it, and the owner sends it themselves. */
export function Tell({ words, name, message, phone, title, button, look }: { words: Words; name: string; message: string; phone: string; title?: string; button?: string; look?: "second" }) {
  const { tell: say } = words.t;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{title ?? say.title(name)}</h2>
      <p className="rounded-[15px] bg-page px-4 pt-3.5 pb-3 text-pretty text-[17px] leading-[23px] wrap-anywhere" data-message>
        {message}
      </p>
      <ButtonLink look={look} href={whatsAppLink(phone, message)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
        <Icon name="chat" /> {button ?? say.button(name)}
      </ButtonLink>
      <p className="text-pretty text-[15px] leading-5 text-soft">{say.opens}</p>
    </Card>
  );
}

type CancelProps = { words: Words; tenancyId: string; name: string; start: string; can: ReturnType<typeof canCancel>; children?: ReactNode };

/** After both have signed: until and on the start day, and only when nothing was paid. */
export function CancelBox({ words: { t: { cancelMove: say }, fullDate }, tenancyId, name, start, can }: CancelProps) {
  const rule = {
    yes: say.can(fullDate(start)),
    waiting: say.waiting,
    paid: say.paid,
    late: "",
  };
  return (
    <div>
      <h3 className="text-[17px] leading-[23px] font-semibold">{say.notComing(name)}</h3>
      <p className="text-pretty text-[15px] leading-5 text-soft">{rule[can]}</p>
      {can === "yes" && (
        <ButtonLink look="second" href={`/owner/tenants/${tenancyId}/cancel`} className="mt-3">
          {say.button}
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
