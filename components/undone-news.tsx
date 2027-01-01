import { fullDate } from "@/lib/words";
import { Hint } from "./visit-pieces";

type Props = { undone: { markedOn: string; undoneOn: string } } & ({ /** For the tenant. */ owner: string; livesHere: boolean } | { /** For the owner. */ tenant: string });

/** "Moved out" was undone. Both sides read the same news. */
export function UndoneNews(props: Props) {
  const { markedOn, undoneOn } = props.undone;
  const marked = fullDate(markedOn);
  const sameDay = markedOn === undoneOn;
  const undone = fullDate(undoneOn);
  const words =
    "tenant" in props
      ? `On ${marked} you marked that ${props.tenant} moved out. ${sameDay ? "You undid it on the same day." : `You undid it on ${undone}.`} ${props.tenant} can read this too.`
      : `On ${marked} ${props.owner} marked that you moved out. ${sameDay ? `${props.owner} undid it on the same day.` : `${props.owner} undid it on ${undone}.`}${props.livesHere ? " You live here as before." : ""}`;
  return <Hint icon="key">{words}</Hint>;
}
