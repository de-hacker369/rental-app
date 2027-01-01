"use client";

import { Card } from "./cards";
import { useWords } from "./language";

/** A soft grey shape in the place of words, a photo or a button. It does not move. */
export function Shape({ className }: { className: string }) {
  return <div className={`rounded-[10px] bg-line/60 ${className}`} />;
}

function LoadingWords() {
  const { t } = useWords();
  return (
    <p role="status" className="sr-only">
      {t.common.loading}
    </p>
  );
}

function TitleShape() {
  return (
    <div className="flex flex-col gap-2 px-1 py-1">
      <Shape className="h-6 w-56" />
      <Shape className="h-4 w-40" />
    </div>
  );
}

function PhotoTopShape() {
  return (
    <div className="-mx-4 -mt-8 flex h-[222px] items-end bg-line/60 p-4 sm:mx-0 sm:mt-0 sm:h-[280px] sm:rounded-[26px]">
      <div className="h-[92px] w-full rounded-[22px] bg-card/70 sm:max-w-[420px]" />
    </div>
  );
}

function CardShape({ lines = 2, className = "" }: { lines?: number; className?: string }) {
  return (
    <Card className={`flex flex-col gap-3 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Shape key={i} className={i ? "h-4 w-full" : "h-5 w-2/5"} />
      ))}
    </Card>
  );
}

/** For a page with a photo on top: the dashboard and a home. */
export function PhotoPageShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <PhotoTopShape />
      <div className="grid gap-4 sm:grid-cols-2">
        <CardShape lines={4} />
        <CardShape lines={4} />
        <CardShape lines={3} />
        <CardShape lines={3} />
      </div>
    </div>
  );
}

/** The dashboard: a photo on a phone, a greeting on a computer. */
export function DashboardShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <div className="lg:hidden">
        <PhotoTopShape />
      </div>
      <div className="hidden lg:block">
        <TitleShape />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1.1fr]">
        <CardShape lines={6} />
        <CardShape lines={6} />
        <CardShape lines={6} className="lg:col-span-2 xl:col-span-1" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Shape className="h-[190px] rounded-[24px] lg:h-[300px]" />
        <Shape className="h-[190px] rounded-[24px] lg:h-[300px]" />
      </div>
    </div>
  );
}

export function ListPageShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <TitleShape />
      <CardShape lines={5} />
      <CardShape lines={3} />
    </div>
  );
}

/** For a page with a title and cards, such as a form or the account page. */
export function CardPageShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <TitleShape />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <CardShape lines={5} />
        <CardShape lines={4} />
      </div>
    </div>
  );
}

/** For the Money page and the costs of one home: the month switch, a big card and a list. */
export function MoneyPageShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <TitleShape />
      <Shape className="h-14 sm:max-w-[420px]" />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="flex flex-col gap-3">
          <Shape className="h-5 w-2/5" />
          <Shape className="h-9 w-3/5" />
          <Shape className="h-[230px]" />
        </Card>
        <CardShape lines={5} />
      </div>
    </div>
  );
}

/** The areas with free homes. */
export function AreaShapes() {
  return (
    <div data-loading className="flex flex-col gap-4">
      <LoadingWords />
      <TitleShape />
      <Shape className="h-[52px] sm:max-w-[560px]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Shape key={i} className="h-[148px] rounded-[20px] sm:h-[190px]" />
        ))}
      </div>
    </div>
  );
}

/** The public list. On a computer the filters are on the left. */
export function ResultShapes() {
  return (
    <div data-loading className="grid gap-4 lg:grid-cols-[300px_1fr] lg:gap-5">
      <LoadingWords />
      <div className="hidden lg:block">
        <CardShape lines={9} />
      </div>
      <div className="flex flex-col gap-4 lg:col-start-2">
        <TitleShape />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Shape key={i} className="h-[285px] rounded-[24px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
