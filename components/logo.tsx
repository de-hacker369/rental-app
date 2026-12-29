type LogoProps = {
  /** "whole" has the name and the slogan under the picture. "mark" is the picture only. */
  part: "whole" | "mark";
  /** In pixels. The height follows, so the logo never stretches. */
  width: number;
  alt: string;
  className?: string;
};

const shapes = { whole: { file: "logo", height: 420 / 520 }, mark: { file: "mark", height: 1 } };

/** The Prime Rentals logo from Figma: the light one in the light theme, the dark one in the dark theme. */
export function Logo({ part, width, alt, className = "" }: LogoProps) {
  const { file, height } = shapes[part];
  // "lazy": the browser gets only the one that shows.
  const size = { width, height: Math.round(width * height), alt, loading: "lazy" as const };
  return (
    <>
      <img src={`/brand/${file}-light.svg`} {...size} className={`dark:hidden ${className}`} />
      <img src={`/brand/${file}-dark.svg`} {...size} className={`hidden dark:block ${className}`} />
    </>
  );
}
