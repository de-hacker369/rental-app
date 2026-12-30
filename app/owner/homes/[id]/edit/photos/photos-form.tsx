"use client";

import type { FormEvent } from "react";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { PhotoTiles, usePhotos } from "@/components/photo-tiles";
import { SendButton } from "@/components/send-button";
import { savePhotos } from "../actions";
import { useSave } from "../use-save";

const nothing = () => {};

export function PhotosForm({ homeId, saved }: { homeId: string; saved: string[] }) {
  const photos = usePhotos(homeId, saved, nothing, saved);
  const { busy, problem, setProblem, save } = useSave();

  function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (photos.busy) return setProblem("The photos are still on their way. Wait until they finish, then save.");
    if (photos.failed) return setProblem("A photo was not sent. Try it again or remove it, then save.");
    save(() => savePhotos(homeId, photos.photos.flatMap(({ path }) => path ?? [])));
  }

  return (
    <form method="post" onSubmit={send} className="grid items-start gap-4 sm:grid-cols-2">
      <Card className="pb-5! sm:col-span-2">
        <PhotoTiles {...photos} order />
      </Card>
      <p className="px-1 text-[15px] leading-5 text-soft">We remove the place and time that a phone hides inside a photo. Nothing changes for visitors until you save.</p>
      <div className="flex flex-col gap-4 sm:col-start-2">
        {problem && <ErrorMessage>{problem}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label="Save the changes" sendingLabel="Saving" sentLabel="Saved" />
      </div>
    </form>
  );
}
