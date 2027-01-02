"use client";

import type { FormEvent } from "react";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { PhotoTiles, usePhotos } from "@/components/photo-tiles";
import { SendButton } from "@/components/send-button";
import { savePhotos } from "../actions";
import { useSave } from "../use-save";

const nothing = () => {};

export function PhotosForm({ homeId, saved }: { homeId: string; saved: string[] }) {
  const { editHome: say, propertyForm, costForm, details } = useWords().t;
  const photos = usePhotos(homeId, saved, nothing, saved);
  const { busy, problem, setProblem, save } = useSave();

  function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (photos.busy) return setProblem(propertyForm.problems.wait);
    if (photos.failed) return setProblem(propertyForm.problems.failed);
    save(() => savePhotos(homeId, photos.photos.flatMap(({ path }) => path ?? [])));
  }

  return (
    <form method="post" onSubmit={send} className="grid items-start gap-4 sm:grid-cols-2">
      <Card className="pb-5! sm:col-span-2">
        <PhotoTiles {...photos} order />
      </Card>
      <p className="px-1 text-[15px] leading-5 text-soft">{say.photosHow}</p>
      <div className="flex flex-col gap-4 sm:col-start-2">
        {problem && <ErrorMessage>{problem}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label={costForm.saveChanges} sendingLabel={details.saving} sentLabel={details.saved} />
      </div>
    </form>
  );
}
