"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button, IconButton } from "@/components/button";
import { Card, GlassCard } from "@/components/cards";
import { homes, type SampleHome } from "./homes";

const still = "(prefers-reduced-motion: reduce)";
const mouse = "(hover: hover) and (pointer: fine)";
const useMedia = (words: string) =>
  useSyncExternalStore(
    (changed) => {
      const list = matchMedia(words);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    () => matchMedia(words).matches,
    () => false,
  );
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Counts the pictures (frames) that this phone really draws while an effect plays. */
function startMeter() {
  const times: number[] = [];
  let on = true;
  requestAnimationFrame(function count(now) {
    times.push(now);
    if (on) requestAnimationFrame(count);
  });
  return () => {
    on = false;
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    if (!gaps.length) return "";
    const second = Math.round((gaps.length * 1000) / (times[times.length - 1] - times[0]));
    return `On this device: ${second} pictures a second, longest wait ${Math.round(Math.max(...gaps))} ms.`;
  };
}

type EffectProps = { number: number; title: string; time: string; about: string; video: string; note?: string; measured: string; play: () => void; children: ReactNode };

function Effect({ number, title, time, about, video, note, measured, play, children }: EffectProps) {
  return (
    <Card className="flex flex-col gap-4 pb-5!">
      <div>
        <h2 className="text-[19px] leading-[26px] font-semibold">
          {number}. {title}
        </h2>
        <p className="text-[17px] leading-[23px] font-semibold text-accent" data-time>
          {time}
        </p>
        <p className="pt-1 text-[17px] leading-[23px] text-pretty text-soft">{about}</p>
      </div>
      {children}
      <Button onClick={play} data-again={number}>
        Play again
      </Button>
      <p role="status" className="min-h-[22px] text-base leading-[22px] text-soft">
        {measured}
      </p>
      <div>
        <h3 className="pb-2 text-[17px] leading-[23px] font-semibold">Video: the same on a computer</h3>
        <video controls muted playsInline preload="none" poster={`/movement/${video}.jpg`} src={`/movement/${video}.mp4`} aria-label={`${title}, on a computer`} className="aspect-video w-full rounded-[14px] bg-bar" />
        <p className="pt-2 text-base leading-[22px] text-soft">First at the real speed, then 4 times slower.{note && ` ${note}`}</p>
      </div>
    </Card>
  );
}

const photoSizes = "(min-width: 820px) 820px, 100vw";

function CardWords({ home }: { home: SampleHome }) {
  return (
    <span className="flex justify-between gap-3 px-[18px] pt-4 pb-3.5">
      <span className="min-w-0">
        <span className="block text-[18px] leading-6 font-semibold">{home.name}</span>
        <span className="block pt-0.5 text-[15px] leading-5 text-soft">{home.size}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[18px] leading-6 font-semibold">{home.rent}</span>
        <span className="block pt-0.5 text-[15px] leading-5 text-soft">a month</span>
      </span>
    </span>
  );
}

/** 1. The browser takes a picture before and after, and moves the one into the other (View Transitions, as the theme button). */
function Grow() {
  const [open, setOpen] = useState(false);
  const [measured, setMeasured] = useState("");
  const card = useRef<HTMLSpanElement>(null);
  const page = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLElement>(null);
  const busy = useRef(false);
  const home = homes[1];

  async function move(next: boolean) {
    if (busy.current) return;
    const change = () => {
      flushSync(() => setOpen(next));
      if (next) page.current?.showModal();
      else page.current?.close();
    };
    if (!document.startViewTransition || matchMedia(still).matches) return change();
    busy.current = true;
    const html = document.documentElement;
    const [from, to] = next ? [card, top] : [top, card];
    // The big photo is ready before anything moves, so it never opens on an empty place.
    await top.current?.querySelector("img")?.decode().catch(() => {});
    html.dataset.growing = "";
    from.current!.style.viewTransitionName = "house";
    const transition = document.startViewTransition(() => {
      from.current!.style.viewTransitionName = "";
      change();
      to.current!.style.viewTransitionName = "house";
    });
    try {
      await transition.ready;
      const stop = startMeter();
      await transition.finished;
      setMeasured(stop());
    } catch {
      // The browser skipped the movement. The page still changed.
    } finally {
      to.current!.style.viewTransitionName = "";
      delete html.dataset.growing;
      busy.current = false;
    }
  }

  return (
    <Effect number={1} title="A photo grows into the house page" time="350 milliseconds" about="Tap the card, or the button. Back makes it small again." video="1-grow" measured={measured} play={() => move(true)}>
      <button type="button" onClick={() => move(true)} className="press block w-full cursor-pointer rounded-[24px] bg-page text-left">
        <span ref={card} className="relative block h-[178px] overflow-hidden rounded-t-[24px] bg-bar sm:h-[240px]">
          <Image src={home.photo} alt="" fill sizes={photoSizes} className="object-cover" />
        </span>
        <CardWords home={home} />
      </button>
      <dialog
        ref={page}
        aria-label="Sample house page"
        onCancel={(event) => {
          event.preventDefault();
          move(false);
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-page text-ink"
      >
        <div className="mx-auto flex max-w-[820px] flex-col gap-4 pb-10 sm:px-6 sm:pt-8">
          <header ref={top} className="relative flex h-[360px] flex-col justify-between overflow-hidden bg-bar p-4 sm:rounded-[26px]">
            <Image src={home.photo} alt="" fill loading="eager" sizes={photoSizes} className="object-cover object-[50%_60%]" />
            <IconButton icon="back" label="Back" onClick={() => move(false)} className="relative" />
            <GlassCard className="relative rounded-[22px] px-5 pt-4 pb-3 sm:max-w-[480px]">
              <h2 className="font-title text-[25px] leading-[32px] font-bold">Come home to {home.area}</h2>
              <p className="font-title text-[17px] leading-[24px] font-bold">{home.name}</p>
              <p className="pt-1 text-base leading-[22px]">{home.size}</p>
            </GlassCard>
          </header>
          <div className="px-4 sm:px-0">
            <Card>
              <dl className="divide-y divide-line text-[17px] leading-[23px]">
                {[
                  ["Rent a month", `TZS ${home.rent}`],
                  ["Water", "DAWASA and a tank"],
                  ["Parking", "Yes"],
                ].map(([name, value]) => (
                  <div key={name} className="flex justify-between gap-4 py-3">
                    <dt className="text-soft">{name}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>
        </div>
      </dialog>
    </Effect>
  );
}

/** Scrolls a box by itself, like a thumb that moves evenly. */
async function scrollBy(box: HTMLElement, to: number, ms: number) {
  const from = box.scrollTop;
  const start = performance.now();
  await new Promise<void>((done) =>
    requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - start) / ms);
      box.scrollTop = from + (to - from) * part;
      if (part < 1) requestAnimationFrame(step);
      else done();
    }),
  );
}

const box = "overflow-y-auto overscroll-contain rounded-[18px] border border-line bg-page";

/** 2. Only cards that are still out of sight wait. Without the script, or with reduce motion, every card is simply there. */
function Appear() {
  const [measured, setMeasured] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});

  function prepare() {
    stop.current();
    const inside = list.current!;
    const cards = [...inside.querySelectorAll<HTMLElement>("li")];
    for (const card of cards) delete card.dataset.move;
    if (matchMedia(still).matches) return;
    const edge = inside.getBoundingClientRect().bottom;
    const later = cards.filter((card) => card.getBoundingClientRect().top > edge);
    const watch = new IntersectionObserver(
      (seen) => {
        for (const { isIntersecting, target } of seen) {
          if (!isIntersecting) continue;
          (target as HTMLElement).dataset.move = "show";
          watch.unobserve(target);
        }
      },
      { root: inside, rootMargin: "0px 0px -24px 0px" },
    );
    for (const card of later) {
      card.dataset.move = "wait";
      watch.observe(card);
    }
    stop.current = () => watch.disconnect();
  }

  useEffect(() => {
    prepare();
    return () => stop.current();
  }, []);

  async function play() {
    const inside = list.current!;
    inside.scrollTop = 0;
    prepare();
    if (matchMedia(still).matches) return;
    await wait(250);
    const read = startMeter();
    await scrollBy(inside, inside.scrollHeight - inside.clientHeight, 2200);
    await wait(350);
    setMeasured(read());
  }

  return (
    <Effect number={2} title="Cards appear softly" time="350 milliseconds for each card" about="Scroll inside the box, or tap the button and it scrolls by itself." video="2-appear" note="The list is longer here than it is now, so there is something to scroll." measured={measured} play={play}>
      <div ref={list} data-box tabIndex={0} role="region" aria-label="Sample list" className={`${box} h-[430px] p-3`}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {homes.map((home, i) => (
            <li key={home.name} style={{ ["--move-delay" as string]: `${(i % 2) * 50}ms` }} className="overflow-hidden rounded-[24px] bg-card">
              <span className="relative block h-[178px] bg-bar">
                <Image src={home.photo} alt="" fill loading="eager" sizes={photoSizes} className="object-cover" />
              </span>
              <CardWords home={home} />
            </li>
          ))}
        </ul>
      </div>
    </Effect>
  );
}

/** 3. */
function Lift() {
  const [measured, setMeasured] = useState("");
  const [playing, setPlaying] = useState(false);
  const withMouse = useMedia(mouse);
  const home = homes[2];

  async function play() {
    if (playing) return;
    const read = startMeter();
    setPlaying(true);
    await wait(withMouse ? 700 : 350);
    setPlaying(false);
    await wait(300);
    if (!matchMedia(still).matches) setMeasured(read());
  }

  return (
    <Effect
      number={3}
      title={withMouse ? "A card lifts under the mouse" : "A card presses in on a tap"}
      time={withMouse ? "250 milliseconds" : "150 milliseconds"}
      about={withMouse ? "Move the mouse over the card. On a phone it presses in on a tap." : "Hold your thumb on the card, then let go. On a computer it lifts under the mouse, see the video."}
      video="3-lift"
      measured={measured}
      play={play}
    >
      <div className="rounded-[18px] bg-page p-4">
        <button type="button" data-play={playing ? (withMouse ? "lift" : "press") : undefined} className="move-card block w-full touch-manipulation cursor-pointer rounded-[24px] text-left select-none">
          <span className="block overflow-hidden rounded-[24px] bg-card">
            <span className="relative block h-[178px] overflow-hidden bg-bar sm:h-[240px]">
              <Image src={home.photo} alt="" fill sizes={photoSizes} className="object-cover" />
            </span>
            <CardWords home={home} />
          </span>
        </button>
      </div>
    </Effect>
  );
}

/** 4. */
function Slower() {
  const [measured, setMeasured] = useState("");
  const inside = useRef<HTMLDivElement>(null);

  async function play() {
    const view = inside.current!;
    view.scrollTop = 0;
    const end = view.scrollHeight - view.clientHeight;
    if (matchMedia(still).matches) return;
    await wait(250);
    const read = startMeter();
    await scrollBy(view, end, 1600);
    await scrollBy(view, 0, 1600);
    setMeasured(read());
  }

  return (
    <Effect
      number={4}
      title="The big photo moves slower"
      time="No time of its own: it follows your thumb"
      about="Scroll inside the box, or tap the button and it scrolls by itself. When the page moves 100 steps, the photo moves 70."
      video="4-slower"
      note="Here the first page scrolls only a little. On a phone it does not scroll at all, so there you would not see this effect."
      measured={measured}
      play={play}
    >
      <div ref={inside} data-box tabIndex={0} role="region" aria-label="Sample first page" className={`${box} h-[430px]`} style={{ ["--move-way" as string]: "400px" }}>
        <div className="relative flex h-[400px] items-end overflow-clip bg-bar p-4">
          <Image src="/photos/tegeta-house-wide.jpg" alt="" fill sizes={photoSizes} className="move-slower object-cover object-[70%_50%]" />
          <GlassCard className="relative rounded-[22px] px-5 pt-5 pb-4">
            <p className="font-title text-[25px] leading-[32px] font-bold">Discover your dream home</p>
            <p className="pt-1 text-[17px] leading-[23px]">Houses, apartments and rooms in Dar es Salaam.</p>
          </GlassCard>
        </div>
        <ul className="grid gap-4 p-3 sm:grid-cols-2">
          {homes.slice(1, 5).map((home) => (
            <li key={home.name} className="overflow-hidden rounded-[24px] bg-card">
              <span className="relative block h-[178px] bg-bar">
                <Image src={home.photo} alt="" fill loading="eager" sizes={photoSizes} className="object-cover" />
              </span>
              <CardWords home={home} />
            </li>
          ))}
        </ul>
      </div>
    </Effect>
  );
}

export function Effects() {
  const nothingMoves = useMedia(still);
  return (
    <>
      {nothingMoves && (
        <Card>
          <h2 className="text-[19px] leading-[26px] font-semibold">Your phone asks for less movement</h2>
          <p className="pt-1 text-[17px] leading-[23px] text-soft">So nothing moves on this page. Only the videos play, when you tap them.</p>
        </Card>
      )}
      <Grow />
      <Appear />
      <Lift />
      <Slower />
    </>
  );
}
