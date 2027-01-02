import type { en } from "../en";
import { account } from "./account";
import { login } from "./login";
import { find } from "./find";
import { visit } from "./visit";
import { rent } from "./rent";
import { tenant } from "./tenant";
import { mypages } from "./mypages";
import { shared } from "./shared";
import { owner } from "./owner";
import { ownerrent } from "./ownerrent";
import { ownertenant } from "./ownertenant";
import { ownerask } from "./ownerask";
import { ownerhomes } from "./ownerhomes";
import { ownermoney } from "./ownermoney";
import { ownerpapers } from "./ownerpapers";

export const sw: typeof en = { ...account, ...login, ...find, ...visit, ...rent, ...tenant, ...mypages, ...shared, ...owner, ...ownerrent, ...ownertenant, ...ownerask, ...ownerhomes, ...ownermoney, ...ownerpapers };
