"use client";

import { useWords } from "./language";
import { Hint } from "./visit-pieces";

type Props = { undone: { markedOn: string; undoneOn: string } } & ({ /** For the tenant. */ owner: string; livesHere: boolean } | { /** For the owner. */ tenant: string });

/** "Moved out" was undone. Both sides read the same news. */
export function UndoneNews(props: Props) {
  const { t, fullDate } = useWords();
  const { markedOn, undoneOn } = props.undone;
  const marked = fullDate(markedOn);
  const sameDay = markedOn === undoneOn;
  const undone = fullDate(undoneOn);
  const words =
    "tenant" in props
      ? `On ${marked} you marked that ${props.tenant} moved out. ${sameDay ? "You undid it on the same day." : `You undid it on ${undone}.`} ${props.tenant} can read this too.`
      : [sameDay ? t.undone.sameDay(marked, props.owner) : t.undone.later(marked, props.owner, undone), props.livesHere && t.undone.asBefore].filter(Boolean).join(" ");
  return <Hint icon="key">{words}</Hint>;
}
