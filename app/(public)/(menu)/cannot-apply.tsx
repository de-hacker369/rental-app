import { logOut } from "@/app/(login)/actions";
import { Button, ButtonLink } from "@/components/button";
import { Message } from "@/components/visit-pieces";
import { NotYou } from "@/components/your-account";
import { getWords } from "@/lib/get-words";

/** An owner, or someone who already rents, opened an application. */
export async function CannotApply({ why }: { why: "owner" | "has home" }) {
  const { t } = await getWords();
  return (
    <div className="sm:max-w-[480px]">
      {why === "owner" ? (
        <Message icon="user" title={t.apply.ownerTitle}>
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">{t.apply.owner}</p>
          <form action={logOut} className="w-full">
            <Button look="second" type="submit">
              {t.account.logOut}
            </Button>
          </form>
        </Message>
      ) : (
        <Message icon="key" title={t.apply.hasHomeTitle}>
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">{t.apply.hasHome}</p>
          <ButtonLink href="/tenant">{t.apply.openRent}</ButtonLink>
          <NotYou />
        </Message>
      )}
    </div>
  );
}
