import { logOut } from "@/app/(login)/actions";
import { Button } from "./button";
import { Card } from "./cards";
import { DetailsForm } from "./details-form";
import { PageTitle } from "./page-title";
import { ThemeSwitch } from "./theme-switch";

export function ThemeCard() {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[19px] leading-[26px] font-semibold">Light or dark</h2>
      <ThemeSwitch />
      <p className="text-[15px] leading-5 text-soft">This phone or computer remembers your choice.</p>
    </Card>
  );
}

type AccountProps = { about: string; name: string; phone: string };

export function Account({ about, name, phone }: AccountProps) {
  return (
    <>
      <PageTitle title="Your account">{about}</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card>
          <DetailsForm name={name} phone={phone} />
        </Card>
        <div className="flex flex-col gap-4">
          <ThemeCard />
          <form action={logOut}>
            <Button look="second" type="submit">
              Log out
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
