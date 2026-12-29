// The shapes come from the Figma file. The colour comes from the text around them.
const paths = {
  home: "M3.66667 10.0833L11 3.66667L18.3333 10.0833V18.3333H13.75V12.8333H8.25V18.3333H3.66667V10.0833Z",
  rent: "M4.58333 5.5H17.4167C18.4292 5.5 19.25 6.32081 19.25 7.33333V15.5833C19.25 16.5959 18.4292 17.4167 17.4167 17.4167H4.58333C3.57081 17.4167 2.75 16.5959 2.75 15.5833V7.33333C2.75 6.32081 3.57081 5.5 4.58333 5.5ZM2.75 10.0833H19.25",
  doc: "M8.25 11H13.75M8.25 14.6667H13.75M5.5 2.75H12.8333L16.5 6.41667V19.25H5.5V2.75Z",
  user: "M14.6667 7.33333C14.6667 9.35838 13.025 11 11 11C8.97496 11 7.33333 9.35838 7.33333 7.33333C7.33333 5.30829 8.97496 3.66667 11 3.66667C13.025 3.66667 14.6667 5.30829 14.6667 7.33333ZM3.66667 18.3333C4.58333 14.6667 7.33333 12.8333 11 12.8333C14.6667 12.8333 17.4167 14.6667 18.3333 18.3333",
  back: "M13.2917 4.58333L6.875 11L13.2917 17.4167",
  plus: "M11 4.58333V17.4167M4.58333 11H17.4167",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-late">
      <path d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" />
      <path d="M12 7V13M12 16.5V16.6" />
    </svg>
  );
}
