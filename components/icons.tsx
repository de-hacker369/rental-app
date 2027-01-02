// The shapes come from the Figma file, except sun, moon, phone and the ones below it other than next, camera and share, which are our own. The colour comes from the text around them.
const paths = {
  calendar: "M4 6H18V18.5H4V6ZM4 10H18M7.8 3.5V6M14.2 3.5V6",
  link: "M9 13L13 9M10 6.5L12.2 4.3A3.6 3.6 0 0 1 17.4 9.4L15.2 11.6M12 15.5L9.8 17.7A3.6 3.6 0 0 1 4.6 12.6L6.8 10.4",
  home: "M3.66667 10.0833L11 3.66667L18.3333 10.0833V18.3333H13.75V12.8333H8.25V18.3333H3.66667V10.0833Z",
  rent: "M4.58333 5.5H17.4167C18.4292 5.5 19.25 6.32081 19.25 7.33333V15.5833C19.25 16.5959 18.4292 17.4167 17.4167 17.4167H4.58333C3.57081 17.4167 2.75 16.5959 2.75 15.5833V7.33333C2.75 6.32081 3.57081 5.5 4.58333 5.5ZM2.75 10.0833H19.25",
  doc: "M8.25 11H13.75M8.25 14.6667H13.75M5.5 2.75H12.8333L16.5 6.41667V19.25H5.5V2.75Z",
  user: "M14.6667 7.33333C14.6667 9.35838 13.025 11 11 11C8.97496 11 7.33333 9.35838 7.33333 7.33333C7.33333 5.30829 8.97496 3.66667 11 3.66667C13.025 3.66667 14.6667 5.30829 14.6667 7.33333ZM3.66667 18.3333C4.58333 14.6667 7.33333 12.8333 11 12.8333C14.6667 12.8333 17.4167 14.6667 18.3333 18.3333",
  back: "M13.2917 4.58333L6.875 11L13.2917 17.4167",
  plus: "M11 4.58333V17.4167M4.58333 11H17.4167",
  sun: "M14.5 11A3.5 3.5 0 1 1 7.5 11A3.5 3.5 0 0 1 14.5 11ZM11 2.75V4M11 18V19.25M2.75 11H4M18 11H19.25M5.17 5.17L6.05 6.05M15.95 15.95L16.83 16.83M5.17 16.83L6.05 15.95M15.95 6.05L16.83 5.17",
  moon: "M18.5 12.6A7.75 7.75 0 1 1 9.4 3.5A6.1 6.1 0 0 0 18.5 12.6Z",
  phone: "M7.33333 2.75H14.6667C15.6792 2.75 16.5 3.57081 16.5 4.58333V17.4167C16.5 18.4292 15.6792 19.25 14.6667 19.25H7.33333C6.32081 19.25 5.5 18.4292 5.5 17.4167V4.58333C5.5 3.57081 6.32081 2.75 7.33333 2.75ZM10 16.2H12",
  next: "M8.25 4.58333L14.6667 11L8.25 17.4167",
  camera: "M3.66667 7.33333H6.41667L8.25 4.58333H13.75L15.5833 7.33333H18.3333V17.4167H3.66667V7.33333ZM14.2083 11.9167C14.2083 13.6886 12.7719 15.125 11 15.125C9.22809 15.125 7.79167 13.6886 7.79167 11.9167C7.79167 10.1448 9.22809 8.70833 11 8.70833C12.7719 8.70833 14.2083 10.1448 14.2083 11.9167Z",
  share: "M11 13.75V3.66667M7.33333 6.875L11 3.20833L14.6667 6.875M4.58333 11.9167V18.3333H17.4167V11.9167",
  search: "M16 9.5A6.5 6.5 0 1 1 3 9.5A6.5 6.5 0 0 1 16 9.5ZM14.3 14.3L19 19",
  filter: "M3.5 7H11M15 7H18.5M3.5 15H7M11 15H18.5M15 7A2 2 0 1 1 11 7A2 2 0 0 1 15 7ZM11 15A2 2 0 1 1 7 15A2 2 0 0 1 11 15Z",
  money: "M3 18.5H19M6 18.5V9.5M11 18.5V4M16 18.5V12.5",
  open: "M4.58333 8.25L11 14.6667L17.4167 8.25",
  tick: "M4.5 11.5L9 16L17.5 6.5",
  up: "M11 17.5V4.5M6 9.5L11 4.5L16 9.5",
  key: "M13.2 8.8L4 18V19H7V17H9V15H11L12.6 13.4M19 7.5A4.5 4.5 0 1 1 10 7.5A4.5 4.5 0 0 1 19 7.5ZM15.4 6.6V6.7",
  call: "M7.8 3.7L9.4 7.6L7.6 9.2C8.5 11.2 10.4 13.2 12.7 14.3L14.4 12.6L18.3 14.2V17.2C18.3 17.9 17.7 18.4 17 18.3C10 17.7 4.3 12 3.7 5C3.6 4.3 4.1 3.7 4.8 3.7H7.8Z",
  chat: "M11 3.2A7.8 7.8 0 1 1 7.3 17.9L3.4 18.8L4.4 15.1A7.8 7.8 0 0 1 11 3.2Z",
  water: "M11 2.9C13.6 6 16.3 9 16.3 12.8A5.3 5.3 0 0 1 5.7 12.8C5.7 9 8.4 6 11 2.9Z",
  power: "M12.2 2.8L5 12.4H10.4L9.8 19.2L17 9.6H11.6L12.2 2.8Z",
  fence: "M3.5 18.5V7.5L6 4.5L8.5 7.5V18.5M8.5 7.5L11 4.5L13.5 7.5V18.5M13.5 7.5L16 4.5L18.5 7.5V18.5M3.5 11H18.5M3.5 15H18.5",
  bed: "M3 5.5V17.5M3 14.5H19V17.5M19 14.5V11.5A2 2 0 0 0 17 9.5H9.5V14.5M6.3 11.2V11.3",
  car: "M4 11.5L5.6 6.8H16.4L18 11.5M4 11.5H18V16H4V11.5ZM6 16V18M16 16V18M7 13.8H7.1M15 13.8H15.1",
  pin: "M11 19.3C8 15.8 5.2 12.6 5.2 8.9A5.8 5.8 0 0 1 16.8 8.9C16.8 12.6 14 15.8 11 19.3ZM13 9A2 2 0 1 1 9 9A2 2 0 0 1 13 9Z",
  mail: "M4.5 5H17.5C18.3 5 19 5.7 19 6.5V15.5C19 16.3 18.3 17 17.5 17H4.5C3.7 17 3 16.3 3 15.5V6.5C3 5.7 3.7 5 4.5 5ZM3.5 6.5L11 12L18.5 6.5",
  lock: "M6 10H16C16.8 10 17.5 10.7 17.5 11.5V17C17.5 17.8 16.8 18.5 16 18.5H6C5.2 18.5 4.5 17.8 4.5 17V11.5C4.5 10.7 5.2 10 6 10ZM7.3 10V7.2A3.7 3.7 0 0 1 14.7 7.2V10",
  close: "M5.5 5.5L16.5 16.5M16.5 5.5L5.5 16.5",
  down: "M11 4.5V17.5M6 12.5L11 17.5L16 12.5",
  help: "M19 11A8 8 0 1 1 3 11A8 8 0 0 1 19 11ZM8.7 8.8A2.4 2.4 0 1 1 11.9 11.1C11.3 11.4 11 11.8 11 12.5M11 15.3V15.4",
  globe: "M19 11A8 8 0 1 1 3 11A8 8 0 0 1 19 11ZM3.3 11H18.7M11 3C13.2 5.2 14.3 7.9 14.3 11C14.3 14.1 13.2 16.8 11 19C8.8 16.8 7.7 14.1 7.7 11C7.7 7.9 8.8 5.2 11 3Z",
  bin: "M4 6H18M8.5 6V3.7H13.5V6M5.7 6L6.5 18.5H15.5L16.3 6M9.3 9.5V15M12.7 9.5V15",
  outside: "M12.5 4H18V9.5M18 4L10.5 11.5M15.5 12.5V18H4V6.5H9.5",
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

export function MailIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.25 6.25H23.75C25.1307 6.25 26.25 7.36929 26.25 8.75V21.25C26.25 22.6307 25.1307 23.75 23.75 23.75H6.25C4.86929 23.75 3.75 22.6307 3.75 21.25V8.75C3.75 7.36929 4.86929 6.25 6.25 6.25Z" />
      <path d="M5 8.75L15 16.25L25 8.75" />
    </svg>
  );
}

export function RentIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.25 7.5H23.75C25.1307 7.5 26.25 8.61929 26.25 10V21.25C26.25 22.6307 25.1307 23.75 23.75 23.75H6.25C4.86929 23.75 3.75 22.6307 3.75 21.25V10C3.75 8.61929 4.86929 7.5 6.25 7.5Z" />
      <path d="M3.75 13.75H26.25" />
    </svg>
  );
}

/** The arrow moves up while a photo is on its way, and stops when it has arrived. */
export function UploadIcon({ moving }: { moving: boolean }) {
  return (
    <svg data-moving={moving} width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 overflow-hidden">
      <path className={moving ? "arrow-up" : undefined} d="M11 14V4M7 8L11 4L15 8" />
      <path d="M4.58333 14V18.3333H17.4167V14" />
    </svg>
  );
}

/** The eye opens when the password shows, and closes when it is hidden. */
export function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg data-eye={open ? "open" : "closed"} width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <g className="eye-open">
        <path d="M2.25 11C4.2 7.4 7.3 5.25 11 5.25S17.8 7.4 19.75 11C17.8 14.6 14.7 16.75 11 16.75S4.2 14.6 2.25 11Z" />
        <circle cx="11" cy="11" r="2.6" />
      </g>
      <path className="eye-closed" d="M2.75 9.5C4.7 12.4 7.6 14 11 14S17.3 12.4 19.25 9.5M11 14V17M6 12.9L4.6 15.3M16 12.9L17.4 15.3" />
    </svg>
  );
}
