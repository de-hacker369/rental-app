"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { MAX_PHOTOS } from "@/lib/photo";
import { photoUrl } from "@/lib/photo-url";
import { shrinkPhoto } from "@/lib/shrink-photo";

type Photo = {
  key: string;
  /** Set when the server has saved it. */
  path?: string;
  /** The small photo, kept so it can be sent again. */
  file?: Blob;
  preview?: string;
  percent: number;
  problem?: string;
  /** Trying again cannot help, for example when the file is not a photo. */
  final?: boolean;
};

const problems: Record<string, string> = {
  internet: "Not sent. Check your internet",
  loggedOut: "Not sent. You are logged out",
  photo: "This photo cannot be used",
  big: "This photo is too big",
  many: `${MAX_PHOTOS} photos at most`,
  server: "Not sent. Our fault, try again",
};
const cannotOpen = "Cannot open this file. Use a JPG or PNG";

/** Sends one photo. Only this older way of sending tells how much has gone. */
function send(property: string, file: Blob, onPercent: (percent: number) => void) {
  return new Promise<{ path: string } | { problem: string }>((done) => {
    const request = new XMLHttpRequest();
    request.open("POST", `/owner/photos?property=${property}`);
    request.responseType = "json";
    request.timeout = 120_000;
    request.setRequestHeader("content-type", "image/jpeg");
    request.upload.onprogress = ({ loaded, total }) => onPercent(Math.round((loaded / total) * 100));
    request.onload = () => done(request.response?.path || request.response?.problem ? request.response : { problem: request.status ? "server" : "internet" });
    request.onerror = request.ontimeout = () => done({ problem: "internet" });
    request.send(file);
  });
}

/** The photos of the form: it makes them smaller and sends them one by one, so slow internet has less to do at once. */
export function usePhotos(property: string, saved: string[], onChange: (paths: string[]) => void) {
  const [photos, setPhotos] = useState<Photo[]>(() => saved.map((path) => ({ key: path, path, percent: 100, preview: photoUrl(path) })));
  const list = useRef(photos);
  const queue = useRef<Promise<void>>(Promise.resolve());

  function change(next: Photo[]) {
    list.current = next;
    setPhotos(next);
    onChange(next.flatMap(({ path }) => path ?? []));
  }
  const update = (key: string, news: Partial<Photo>) => change(list.current.map((photo) => (photo.key === key ? { ...photo, ...news } : photo)));
  const stillThere = (key: string) => list.current.some((photo) => photo.key === key);

  function drop(path: string) {
    fetch(`/owner/photos?path=${encodeURIComponent(path)}`, { method: "DELETE", keepalive: true }).catch(() => {});
  }

  function upload(key: string, original?: File) {
    queue.current = queue.current.then(async () => {
      if (!stillThere(key)) return;
      let file = list.current.find((photo) => photo.key === key)?.file;
      if (!file && original) {
        try {
          file = await shrinkPhoto(original);
          update(key, { file, preview: URL.createObjectURL(file) });
        } catch {
          update(key, { problem: cannotOpen, final: true });
          return;
        }
      }
      if (!file) return;
      const result = await send(property, file, (percent) => update(key, { percent }));
      if ("path" in result) {
        if (stillThere(key)) update(key, { path: result.path, file: undefined, percent: 100 });
        else drop(result.path);
      } else update(key, { problem: problems[result.problem] ?? problems.server, final: ["photo", "big", "many"].includes(result.problem) });
    });
  }

  return {
    photos,
    busy: photos.some(({ path, problem }) => !path && !problem),
    failed: photos.filter(({ problem }) => problem).length,
    add(files: File[]) {
      const room = MAX_PHOTOS - list.current.length;
      const chosen = files.slice(0, room).map((file) => ({ file, key: crypto.randomUUID() }));
      change([...list.current, ...chosen.map(({ key }) => ({ key, percent: 0 }))]);
      for (const { file, key } of chosen) upload(key, file);
      return files.length - chosen.length;
    },
    again(key: string) {
      update(key, { problem: undefined, percent: 0 });
      upload(key);
    },
    remove(key: string) {
      const photo = list.current.find((one) => one.key === key);
      if (photo?.preview?.startsWith("blob:")) URL.revokeObjectURL(photo.preview);
      if (photo?.path) drop(photo.path);
      change(list.current.filter((one) => one.key !== key));
    },
  };
}

export function PhotoTiles({ photos, add, again, remove }: ReturnType<typeof usePhotos>) {
  const [tooMany, setTooMany] = useState(0);
  const sent = photos.filter(({ path }) => path).length;
  const sending = photos.find(({ path, problem }) => !path && !problem);

  return (
    <>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-3">
        {photos.map(({ key, preview, path, percent, problem, final }, i) => (
          <li key={key} className="flex flex-col gap-1">
            <div className={`relative aspect-square overflow-hidden rounded-[14px] bg-line ${problem ? "outline-2 -outline-offset-2 outline-late" : ""}`}>
              {/* The photo is already small, so it needs no more work from the server. */}
              {preview && <img src={preview} alt={`Photo ${i + 1}`} className="size-full object-cover" />}
              {!path && !problem && (
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-bar px-2 py-1.5 text-sm leading-4 text-white">
                  <span className="flex h-1.5 overflow-hidden rounded-full bg-white/30">
                    <span className="bg-aqua" style={{ width: `${percent}%` }} />
                  </span>
                  <span>{!preview ? "Preparing" : percent === 0 ? "Waiting" : percent < 100 ? `${percent}%` : "Saving"}</span>
                </div>
              )}
              {i === 0 && path && <span className="absolute inset-x-0 bottom-0 bg-bar px-2 pt-1 pb-0.5 text-sm leading-5 text-white">First photo</span>}
            </div>
            {problem && (
              <p role="alert" className="text-sm leading-[17px] font-medium text-late">
                {problem}
              </p>
            )}
            {problem && !final && (
              <button type="button" onClick={() => again(key)} className="press min-h-11 cursor-pointer text-[15px] font-semibold text-accent">
                Try again
              </button>
            )}
            <button type="button" onClick={() => remove(key)} className="press min-h-11 cursor-pointer text-[15px] font-semibold text-accent">
              Remove<span className="sr-only"> photo {i + 1}</span>
            </button>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <label className="press relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] border-[1.5px] border-dashed border-accent text-center text-[15px] leading-[18px] font-semibold text-accent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3">
              <Icon name="plus" />
              Add photos
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(event) => {
                  setTooMany(add([...(event.target.files ?? [])]));
                  event.target.value = "";
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p role="status" className="sr-only">
        {sending ? "Sending photos" : sent ? `${sent} photos saved` : ""}
      </p>
      {tooMany > 0 && <p className="text-[15px] leading-5 font-medium text-late">{`${MAX_PHOTOS} photos at most, so ${tooMany} not added`}</p>}
    </>
  );
}
