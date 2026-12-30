"use client";

import { useRef, useState } from "react";
import { Icon, UploadIcon } from "@/components/icons";
import { sendPhoto } from "@/lib/send-photo";
import { shrinkPhoto } from "@/lib/shrink-photo";

const problems: Record<string, string> = {
  internet: "The photo was not sent. Check your internet",
  loggedOut: "The photo was not sent, because you are logged out",
  photo: "This photo cannot be used. Choose another one",
  big: "This photo is too big. Choose another one",
  server: "The photo was not sent. This is our fault",
};
const cannotOpen = "Cannot open this file. Use a JPG or PNG photo";

type State = { now: "none" | "sending" | "saved" | "failed"; percent: number; preview?: string; problem?: string; canTry?: boolean };

/** One photo: it is made smaller, sent at once, and kept private. */
export function useReceiptPhoto(tenancyId: string, saved: string | null, onChange: (path: string | null) => void) {
  const [state, setState] = useState<State>({ now: saved ? "saved" : "none", percent: 0 });
  const small = useRef<Blob | null>(null);
  const path = useRef(saved);
  const turn = useRef(0); // a new photo or "Remove" makes the answer for an older one worthless

  function drop(old: string) {
    fetch(`/tenant/receipts?path=${encodeURIComponent(old)}`, { method: "DELETE", keepalive: true }).catch(() => {});
  }
  function clear() {
    turn.current++;
    if (path.current) drop(path.current);
    path.current = null;
    small.current = null;
    if (state.preview) URL.revokeObjectURL(state.preview);
    onChange(null);
  }

  async function upload(preview?: string) {
    const mine = turn.current;
    const file = small.current;
    if (!file) return;
    setState({ now: "sending", percent: 0, preview });
    const result = await sendPhoto(`/tenant/receipts?tenancy=${tenancyId}`, file, (percent) => mine === turn.current && setState({ now: "sending", percent, preview }));
    if (mine !== turn.current) {
      if ("path" in result) drop(result.path);
    } else if ("path" in result) {
      path.current = result.path;
      onChange(result.path);
      setState({ now: "saved", percent: 100, preview });
    } else setState({ now: "failed", percent: 0, preview, problem: problems[result.problem] ?? problems.server, canTry: !["photo", "big"].includes(result.problem) });
  }

  return {
    ...state,
    async choose(file: File) {
      clear();
      const mine = turn.current;
      setState({ now: "sending", percent: 0 });
      try {
        const made = await shrinkPhoto(file);
        if (mine !== turn.current) return;
        small.current = made;
      } catch {
        if (mine === turn.current) setState({ now: "failed", percent: 0, problem: cannotOpen });
        return;
      }
      await upload(URL.createObjectURL(small.current));
    },
    again: () => upload(state.preview),
    remove() {
      clear();
      setState({ now: "none", percent: 0 });
    },
  };
}

export function ReceiptPhoto({ now, percent, preview, problem, canTry, choose, again, remove }: ReturnType<typeof useReceiptPhoto>) {
  if (now === "none") {
    return (
      <label className="press relative flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-[15px] border-[1.5px] border-dashed border-accent px-3 text-[15px] leading-5 font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent">
        <span className="text-accent">
          <Icon name="camera" />
        </span>
        <span className="pt-1">Add a photo of your receipt (optional)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            if (file) choose(file);
          }}
        />
      </label>
    );
  }

  const words = now === "sending" ? (!preview ? "Preparing the photo" : percent < 100 ? `Sending the photo, ${percent}%` : "Saving the photo") : now === "saved" ? "Photo added" : problem;
  return (
    <div className={`flex items-center gap-3 rounded-[15px] border-[1.5px] p-3 ${now === "failed" ? "border-late" : "border-edge"}`}>
      {/* The photo is already small, and it only lives in this browser until the payment is sent. */}
      {preview && <img src={preview} alt="Your receipt" className="size-14 shrink-0 rounded-[10px] object-cover" />}
      <div className="min-w-0 grow">
        <p className={`flex items-center gap-2 text-[15px] leading-5 font-medium ${now === "failed" ? "text-late" : ""}`}>
          {now !== "failed" && (
            <span className="text-accent">{now === "saved" ? <Icon name="tick" /> : <UploadIcon moving />}</span>
          )}
          <span role={now === "failed" ? "alert" : "status"}>{words}</span>
        </p>
        <div className="flex flex-wrap gap-x-5">
          {canTry && (
            <button type="button" onClick={again} className="press min-h-11 min-w-11 cursor-pointer text-[15px] font-semibold text-accent">
              Try again
            </button>
          )}
          <button type="button" onClick={remove} className="press min-h-11 min-w-11 cursor-pointer text-left text-[15px] font-semibold text-accent">
            Remove<span className="sr-only"> the photo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
