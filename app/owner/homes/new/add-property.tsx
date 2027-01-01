"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { saveProperty } from "@/app/owner/actions";
import { AreaField } from "@/components/area-field";
import { Button, IconButton } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { Switch } from "@/components/list-switch";
import { PageTitle } from "@/components/page-title";
import { PhotoTiles, usePhotos } from "@/components/photo-tiles";
import { SendButton, type SendState } from "@/components/send-button";
import { CardPageShapes } from "@/components/skeleton";
import { TextField } from "@/components/text-field";
import { TickChips } from "@/components/tick-chips";
import { TopLine, TopRow } from "@/components/top-row";
import { useChecks } from "@/components/use-checks";
import { areas, fullArea, tidyArea } from "@/lib/areas";
import { whyNoAnswer } from "@/lib/no-answer";
import {
  checkArea, checkFact, checkFreeFrom, checkMapLink, checkPropertyName, checkRent, checkRoomCount, checkRoomName,
  findMapLink, nearLabel, nearThings, newDraft, readRent, roomsOf, stepOneIsRight, type PropertyDraft,
} from "@/lib/property";
import { money } from "@/lib/words";

const problems = {
  unsure: "We could not check if this was saved. Try again. It will not be saved twice. Everything you typed is still here.",
  server: "Not saved. This is our fault, not yours. Everything you typed is still here, so try again in a few minutes.",
  loggedOut: "You are logged out, so we could not check if this was saved. Log in again in this tab, then save. It will not be saved twice.",
  form: "Not saved. Something on this page or the page before is not right. Check both, then try again.",
  photos: "Not saved. The photos were kept for 2 days only. Remove them and add them again.",
  wait: "The photos are still on their way. Wait until they finish, then save.",
  failed: "A photo was not sent. Try it again or remove it, then save.",
};

/** What was typed stays in this tab, also when the phone closes the page while the owner is in Google Maps. */
function readKept(place: string, today: string): PropertyDraft {
  const fresh = newDraft(crypto.randomUUID(), today);
  try {
    const kept = JSON.parse(sessionStorage.getItem(place) ?? "null");
    if (!kept?.id || !Array.isArray(kept.rooms) || !Array.isArray(kept.photos)) return fresh;
    // A form that was started before 30 December 2026 can still hold "1 month", which is no longer a choice.
    return { ...fresh, ...kept, months: ["3", "6", "12"].includes(kept.months) ? kept.months : fresh.months };
  } catch {
    return fresh;
  }
}

const never = () => () => {};

/** The form starts in the browser, because only the browser knows what was typed before. */
export function AddProperty(props: { personId: string; today: string }) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return inBrowser ? <Form {...props} /> : <CardPageShapes />;
}

function Form({ personId, today }: { personId: string; today: string }) {
  const router = useRouter();
  const place = `add-property-${personId}`;
  const [draft, setDraft] = useState(() => readKept(place, today));
  const latest = useRef(draft);
  const saved = useRef(false);

  function set(news: Partial<PropertyDraft>) {
    latest.current = { ...latest.current, ...news };
    setDraft(latest.current);
    try {
      if (!saved.current) sessionStorage.setItem(place, JSON.stringify(latest.current));
    } catch {
      // A private window may refuse. The form still works, it only forgets when the tab closes.
    }
  }

  // Here and not in step 2, so photos keep going when the owner looks at step 1 again.
  const photos = usePhotos(draft.id, draft.photos, (paths) => set({ photos: paths }));

  // The step is in the address, so the phone's own Back button goes from step 2 to step 1.
  const stepTwo = useSearchParams().get("step") === "2" && stepOneIsRight(draft);
  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(stepTwo);
  useEffect(() => {
    if (shown.current === stepTwo) return;
    shown.current = stepTwo;
    window.scrollTo(0, 0);
    top.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [stepTwo]);

  function done(id: string, first: boolean) {
    saved.current = true;
    sessionStorage.removeItem(place);
    // An older version was saved, so there is no tick. The next page says it.
    if (first) return router.replace(`/owner/homes/${id}?first=1`);
    // Long enough to see the tick.
    setTimeout(() => router.replace(`/owner/homes/${id}`), 700);
  }

  return (
    <div ref={top} className="flex flex-col gap-4">
      {stepTwo ? <StepTwo draft={draft} set={set} photos={photos} done={done} /> : <StepOne draft={draft} set={set} />}
    </div>
  );
}

type StepProps = { draft: PropertyDraft; set: (news: Partial<PropertyDraft>) => void };

function StepOne({ draft, set }: StepProps) {
  const { type, rooms } = draft;
  const shownRooms = type === "rooms" ? rooms : rooms.slice(0, 1);
  const { field, checkAll } = useChecks<string>({
    name: checkPropertyName,
    area: checkArea,
    mapLink: checkMapLink,
    ...Object.fromEntries(
      shownRooms.flatMap(({ key }) => [
        ...(type === "rooms"
          ? [[`room-${key}`, (value: string, form: FormData) => checkRoomName(value, shownRooms.filter((other) => other.key !== key).map((other) => String(form.get(`room-${other.key}`) ?? "")))]]
          : []),
        [`rent-${key}`, checkRent],
      ]),
    ),
  });

  function bind(name: string, value: string, save: (value: string) => void, tidy?: (value: string) => string) {
    const { onChange, onBlur, ...rest } = field(name);
    return {
      ...rest,
      value,
      onChange(event: Parameters<typeof onChange>[0]) {
        save(event.target.value);
        onChange(event);
      },
      onBlur(event: Parameters<typeof onBlur>[0]) {
        onBlur(event);
        if (tidy) save(tidy(event.target.value));
      },
    };
  }
  const setRoom = (key: number, news: { name?: string; rent?: string }) => set({ rooms: rooms.map((room) => (room.key === key ? { ...room, ...news } : room)) });
  const tidyRent = (value: string) => (Number.isNaN(readRent(value)) ? value : money(readRent(value)));

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkAll(event.currentTarget)) window.history.pushState(null, "", "?step=2");
  }

  function addRoom() {
    const key = Math.max(...rooms.map((room) => room.key)) + 1;
    let number = rooms.length + 1;
    while (rooms.some((room) => room.name.trim().toLowerCase() === `room ${number}`)) number++;
    set({ rooms: [...rooms, { key, name: `Room ${number}`, rent: rooms.at(-1)?.rent ?? "" }] });
  }

  return (
    <>
      <TopRow href="/owner" />
      <PageTitle title="Add your property">{`Step 1 of 2. The property and its ${type === "rooms" ? "rooms" : "rent"}`}</PageTitle>
      <form method="post" onSubmit={next} noValidate className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-3.5">
          <TextField label="Property name" autoComplete="off" maxLength={100} {...bind("name", draft.name, (name) => set({ name }))} />
          <Choices
            label="Type"
            name="type"
            value={type}
            options={[
              { value: "house", label: "House" },
              { value: "apartment", label: "Apartment" },
              { value: "rooms", label: "Rooms" },
            ]}
            onChange={(value) => set({ type: value })}
          />
          <AreaField label="Area" list={areas} write={fullArea} openAtOnce maxLength={100} placeholder="Choose or type" {...bind("area", draft.area, (area) => set({ area }), tidyArea)} />
          <TextField
            label="Google Maps link"
            autoComplete="off"
            autoCapitalize="none"
            inputMode="url"
            placeholder="Paste the link"
            hint="In Google Maps, find the place, tap Share and copy the link."
            {...bind("mapLink", draft.mapLink, (mapLink) => set({ mapLink }), findMapLink)}
          />
          <p className="text-[15px] leading-5 text-soft">Visitors see only the area. The exact location shows after you accept a viewing.</p>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <h2 className="text-[19px] leading-[26px] font-semibold">{type === "rooms" ? "Rooms and rent in TZS" : "Rent"}</h2>
          {shownRooms.map((room) => (
            <div key={room.key}>
              <div className={type === "rooms" ? "grid grid-cols-2 gap-3" : ""}>
                {type === "rooms" && <TextField label="Name" autoComplete="off" maxLength={100} {...bind(`room-${room.key}`, room.name, (name) => setRoom(room.key, { name }))} />}
                <TextField label={type === "rooms" ? "Rent a month" : "Rent a month (TZS)"} inputMode="numeric" autoComplete="off" placeholder="150,000" {...bind(`rent-${room.key}`, room.rent, (rent) => setRoom(room.key, { rent }), tidyRent)} />
              </div>
              {type === "rooms" && rooms.length > 1 && (
                <button type="button" onClick={() => set({ rooms: rooms.filter(({ key }) => key !== room.key) })} className="press min-h-11 cursor-pointer text-[15px] font-semibold text-accent">
                  Remove<span className="sr-only"> {room.name || "this room"}</span>
                </button>
              )}
            </div>
          ))}
          {type === "rooms" && rooms.length < 50 && (
            <Button look="second" onClick={addRoom}>
              Add another room
            </Button>
          )}
          <Choices label="Rent is paid every (months)" name="months" value={draft.months} options={(["3", "6", "12"] as const).map((value) => ({ value, label: value }))} onChange={(months) => set({ months })} />
          <p className="text-[15px] leading-5 text-soft">You can change this for each tenant.</p>
        </Card>
        <Button type="submit" className="sm:col-start-2">
          Next: photos and facts
        </Button>
      </form>
    </>
  );
}

function StepTwo({ draft, set, photos, done }: StepProps & { photos: ReturnType<typeof usePhotos>; done: (id: string, first: boolean) => void }) {
  const { field, checkAll } = useChecks({ bedrooms: checkRoomCount, bathrooms: checkRoomCount, water: checkFact, security: checkFact, freeFrom: checkFreeFrom });
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const each = roomsOf(draft).length > 1;

  function bind(name: "bedrooms" | "bathrooms" | "water" | "security" | "freeFrom") {
    const { onChange, valid, ...rest } = field(name);
    return {
      ...rest,
      // A date has its own button on the right, and an empty choice needs no tick.
      valid: valid && name !== "freeFrom" && draft[name] !== "",
      value: draft[name],
      onChange(event: Parameters<typeof onChange>[0]) {
        set({ [name]: event.target.value });
        onChange(event);
      },
    };
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || state === "sent") return;
    setProblem(null);
    if (!checkAll(event.currentTarget)) return;
    if (photos.busy) return setProblem("wait");
    if (photos.failed) return setProblem("failed");

    sending.current = true;
    setState("sending");
    try {
      const result = await saveProperty(draft);
      if (result.saved) {
        if (result.saved === "now") setState("sent");
        return done(result.id, result.saved === "first"); // "sending" stays true, so nothing is sent again
      }
      setProblem(result.problem);
    } catch {
      setProblem(await whyNoAnswer());
    }
    setState("ready");
    sending.current = false;
  }

  return (
    <>
      <TopLine back={<IconButton icon="back" label="Back to step 1" onClick={() => window.history.pushState(null, "", window.location.pathname)} />} />
      <PageTitle title="Show it at its best">Step 2 of 2. Photos and facts</PageTitle>
      <form method="post" onSubmit={save} noValidate className="grid items-start gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5">
            <h2 className="text-[19px] leading-[26px] font-semibold">Photos</h2>
            <PhotoTiles {...photos} />
            <p className="text-[15px] leading-5 text-soft">The first photo is the one people see on the list. We remove the place and time that a phone hides inside a photo.</p>
          </Card>
          <Card>
            <Switch label="Show on the public list" hint="You can switch this off any time" on={draft.listed} onChange={(listed) => set({ listed })} />
          </Card>
        </div>
        <Card className="flex flex-col gap-3.5">
          <h2 className="text-[19px] leading-[26px] font-semibold">{each ? "About each room" : "About this home"}</h2>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Bedrooms" inputMode="numeric" autoComplete="off" maxLength={2} {...bind("bedrooms")} />
            <TextField label="Bathrooms" inputMode="numeric" autoComplete="off" maxLength={2} {...bind("bathrooms")} />
          </div>
          <Choices label="Parking" name="parking" value={draft.parking} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} onChange={(parking) => set({ parking })} />
          <TextField label="Water (optional)" autoComplete="off" maxLength={200} placeholder="DAWASA and a tank" {...bind("water")} />
          <Choices label="Electricity meter" name="meter" value={draft.meter} options={[{ value: "own", label: "Its own LUKU" }, { value: "shared", label: "Shared" }]} onChange={(meter) => set({ meter })} />
          <TextField label="Security (optional)" autoComplete="off" maxLength={200} placeholder="Wall, gate and guard" {...bind("security")} />
          <TickChips label="Near this home" options={nearThings.map((value) => ({ value, label: nearLabel(value) }))} chosen={draft.near} onChange={(near) => set({ near })} />
          <TextField label="Free from" type="date" {...bind("freeFrom")} />
        </Card>
        <div className="flex flex-col gap-4 sm:col-start-2">
          {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
          <SendButton state={state} label="Save property" sendingLabel="Saving" sentLabel="Saved" />
        </div>
      </form>
    </>
  );
}
