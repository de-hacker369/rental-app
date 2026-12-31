import { logOut } from "@/app/(login)/actions";
import { Button, ButtonLink } from "@/components/button";
import { Message } from "@/components/visit-pieces";
import { NotYou } from "@/components/your-account";

/** An owner, or someone who already rents, opened an application. */
export function CannotApply({ why }: { why: "owner" | "has home" }) {
  return (
    <div className="sm:max-w-[480px]">
      {why === "owner" ? (
        <Message icon="user" title="You are logged in as an owner">
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">To apply for a home, log out first. Then open this link again.</p>
          <form action={logOut} className="w-full">
            <Button look="second" type="submit">
              Log out
            </Button>
          </form>
        </Message>
      ) : (
        <Message icon="key" title="You already have a home here">
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">You can apply for another one after your owner marks that you moved out.</p>
          <ButtonLink href="/tenant">Open My rent</ButtonLink>
          <NotYou />
        </Message>
      )}
    </div>
  );
}
