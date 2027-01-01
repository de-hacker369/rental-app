import type { en } from "../en";
import { account } from "./account";
import { login } from "./login";
import { find } from "./find";
import { visit } from "./visit";
import { shared } from "./shared";

export const sw: typeof en = { ...account, ...login, ...find, ...visit, ...shared };
