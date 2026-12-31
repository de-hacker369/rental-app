"use client";

import { useRef, useState } from "react";
import { makeInvite } from "@/app/owner/requests/actions";
import { messages, newToken, placeWords } from "@/lib/visits";
import { fullDate } from "@/lib/words";
import { Button, ButtonLink } from "./button";
import { Card } from "./cards";
import { Choices } from "./choices";
import { CopyLink } from "./copy-link";
import { ErrorMessage } from "./error-message";
import { Icon } from "./icons";

const problems = {
  taken: "Not made. Someone already has this home.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if the link was made. Check your internet, then try again.",
};

type InviteCardProps = { home: string; units: { id: string; name: string; rent: number }[] };

/** One private link for one person and one empty home. It is shown only here and now: the database keeps a scrambled form. */
export function InviteCard({ home, units }: InviteCardProps) {
  const [chosen, setChosen] = useState(units[0].id);
  const [made, setMade] = useState<{ unitId: string; token: string; until: string } | null>(null);
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const [busy, setBusy] = useState(false);
  const token = useRef<{ unitId: string; token: string } | null>(null); // the same one when trying again
  const unit = units.find(({ id }) => id === chosen) ?? units[0];
  const link = made?.unitId === unit.id ? made : null;

  async function make() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    if (token.current?.unitId !== unit.id) token.current = { unitId: unit.id, token: newToken() };
    const mine = token.current;
    try {
      const answer = await makeInvite(unit.id, mine.token);
      if (answer.until) {
        setMade({ ...mine, until: answer.until });
        token.current = null;
      } else if ("problem" in answer) setProblem(answer.problem);
    } catch {
      setProblem("unsure");
    }
    setBusy(false);
  }

  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className="text-[19px] leading-[26px] font-semibold">Invite your tenant</h2>
      {units.length > 1 && <Choices label="Which room?" name="invite-room" wrap value={unit.id} options={units.map(({ id: value, name: label }) => ({ value, label }))} onChange={setChosen} />}
      {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
      {link ? (
        <>
          <p className="text-pretty text-[17px] leading-[23px] text-soft">{`Send this link to one person. It works once, for this ${units.length > 1 ? "room" : "home"} only, until ${fullDate(link.until).replaceAll(" ", "\u00a0")}.`}</p>
          <CopyLink path={`/join/${link.token}`} />
          <ButtonLink href={`https://wa.me/?text=${encodeURIComponent(messages.invite(placeWords(home, unit.name), unit.rent, `${location.origin}/join/${link.token}`, link.until))}`} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
            <Icon name="chat" /> Send on WhatsApp
          </ButtonLink>
          <p className="text-pretty text-[15px] leading-5 text-soft">Send it now. For safety, we cannot show this link again. A new link stops this one.</p>
        </>
      ) : (
        <>
          <p className="text-pretty text-[17px] leading-[23px] text-soft">Do you know who will live here? Send them a private link to apply.</p>
          <Button look="second" aria-disabled={busy} onClick={make} className="[&>svg]:-mt-1">
            <Icon name="link" /> <span aria-live="polite">{busy ? "Making the link" : "Make an invite link"}</span>
          </Button>
        </>
      )}
    </Card>
  );
}
