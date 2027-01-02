import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { deleteQuestion, unitWords, whyItStays } from "@/lib/edit-words";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { DeleteCard } from "./delete-card";
import { roomName } from "@/lib/visits";

export const generateMetadata = async () => ({ title: (await getWords()).t.editHome.page });

function Row({ href, title, words }: { href: string; title: string; words: string }) {
  return (
    <Link href={href} className="press flex min-h-[60px] items-center justify-between gap-3 py-2.5">
      <span className="min-w-0">
        <span className="block text-[17px] leading-[23px] font-semibold break-words">{title}</span>
        <span className="block text-[15px] leading-5 text-soft">{words}</span>
      </span>
      <span className="text-accent">
        <Icon name="next" />
      </span>
    </Link>
  );
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditHome({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const home = await getEditHome(person.id, id);
  if (!home) notFound();
  const all = await getWords();
  const { editHome: say, ownerHome } = all.t;
  const { name, units, photos } = home;
  const isRooms = home.type === "rooms";
  const here = `/owner/homes/${id}/edit`;
  const savedUnit = units.find((unit) => unit.id === saved);
  const note = { details: say.detailsSaved, photos: say.photosSaved, removed: say.roomRemoved }[saved ?? ""] ?? (savedUnit && say.isSaved(roomName(savedUnit.name, all)));

  return (
    <>
      <TopRow href={`/owner/homes/${id}`} />
      <PageTitle title={say.title(name)}>{say.about}</PageTitle>
      {note && <SavedNote>{note}</SavedNote>}
      {/* On a computer the rooms are on the right, and the last row takes the space that is left, so the cards on the left stay together. */}
      <div className="grid gap-4 sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:items-start">
        <Card className="flex flex-col divide-y divide-line py-2.5!">
          <Row href={`${here}/details`} title={say.details} words={say.detailsWords} />
          <Row href={`${here}/photos`} title={say.photos} words={photos.length ? ownerHome.photos(photos.length) : say.noPhotos} />
        </Card>
        <Card className="flex flex-col gap-3 pb-5! sm:row-span-2">
          <h2 className="text-[19px] leading-[26px] font-semibold">{isRooms ? say.rooms : say.rentAndFacts}</h2>
          <div className="flex flex-col divide-y divide-line">
            {units.map((unit) => (
              <Row key={unit.id} href={`${here}/rooms/${unit.id}`} title={roomName(unit.name, all)} words={unitWords(unit, all)} />
            ))}
          </div>
          {isRooms && units.length < 50 && (
            <ButtonLink look="second" href={`${here}/rooms/new`}>
              <Icon name="plus" />
              {say.addRoom}
            </ButtonLink>
          )}
        </Card>
        <Card className="flex flex-col gap-3 pb-5!">
          <DeleteCard
            title={say.deleteTitle}
            stays={whyItStays(name, home, false, all)}
            words={say.canDelete}
            label={say.deleteHome(name)}
            question={deleteQuestion(name, home.viewings, all)}
            homeId={id}
          />
        </Card>
      </div>
    </>
  );
}
