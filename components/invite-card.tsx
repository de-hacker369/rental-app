"use client";

import { useRef, useState } from "react";
import { makeInvite } from "@/app/owner/requests/actions";
import { messagesIn, newToken, placeWords, roomName } from "@/lib/visits";
import { Button, ButtonLink } from "./button";
import { Card } from "./cards";
import { Choices } from "./choices";
import { CopyLink } from "./copy-link";
import { ErrorMessage } from "./error-message";
import { Icon } from "./icons";
import { useWords } from "./language";

type InviteCardProps = { home: string; units: { id: string; name: string; rent: number }[] };

/** One private link for one person and one empty home. It is shown only here and now: the database keeps a scrambled form. */
export function InviteCard({ home, units }: InviteCardProps) {
  const words = useWords();
  const { t: { inviteCard: say }, fullDate } = words;
  const [chosen, setChosen] = useState(units[0].id);
  const [made, setMade] = useState<{ unitId: string; token: string; until: string } | null>(null);
  const [problem, setProblem] = useState<keyof typeof say.problems | null>(null);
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
      <h2 className="text-[19px] leading-[26px] font-semibold">{say.title}</h2>
      {units.length > 1 && <Choices label={say.whichRoom} name="invite-room" wrap value={unit.id} options={units.map(({ id: value, name: label }) => ({ value, label: roomName(label, words) }))} onChange={setChosen} />}
      {problem && <ErrorMessage>{say.problems[problem]}</ErrorMessage>}
      {link ? (
        <>
          <p className="text-pretty text-[17px] leading-[23px] text-soft">{(units.length > 1 ? say.onceRoom : say.onceHome)(fullDate(link.until).replaceAll(" ", "\u00a0"))}</p>
          <CopyLink path={`/join/${link.token}`} />
          <ButtonLink href={`https://wa.me/?text=${encodeURIComponent(messagesIn(words).invite(placeWords(home, unit.name, words), unit.rent, `${location.origin}/join/${link.token}`, link.until))}`} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
            <Icon name="chat" /> {say.send}
          </ButtonLink>
          <p className="text-pretty text-[15px] leading-5 text-soft">{say.now}</p>
        </>
      ) : (
        <>
          <p className="text-pretty text-[17px] leading-[23px] text-soft">{say.about}</p>
          <Button look="second" aria-disabled={busy} onClick={make} className="[&>svg]:-mt-1">
            <Icon name="link" /> <span aria-live="polite">{busy ? say.making : say.make}</span>
          </Button>
        </>
      )}
    </Card>
  );
}
