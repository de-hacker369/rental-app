import { account } from "./account";
import { login } from "./login";
import { find } from "./find";
import { shared } from "./shared";

export const en = { ...account, ...login, ...find, ...shared };
