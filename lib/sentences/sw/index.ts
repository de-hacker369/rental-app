import type { en } from "../en";
import { account } from "./account";
import { login } from "./login";
import { shared } from "./shared";

export const sw: typeof en = { ...account, ...login, ...shared };
