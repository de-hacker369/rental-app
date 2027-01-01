"use client";

import { useState, type ComponentProps } from "react";
import { useWords } from "./language";
import { EyeIcon } from "./icons";
import { TextField } from "./text-field";

export function PasswordField(props: Omit<ComponentProps<typeof TextField>, "type" | "end">) {
  const [shown, setShown] = useState(false);
  const { t } = useWords();

  return (
    <TextField
      {...props}
      type={shown ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      end={
        <button
          type="button"
          aria-label={`${shown ? t.common.hide : t.common.show}: ${props.label}`}
          onClick={() => setShown(!shown)}
          className="flex h-[52px] cursor-pointer items-center gap-1.5 rounded-[15px] pr-4 pl-3 text-base font-semibold text-accent"
        >
          <EyeIcon open={shown} />
          <span className="min-w-9 pt-1 text-left">{shown ? t.common.hide : t.common.show}</span>
        </button>
      }
    />
  );
}
