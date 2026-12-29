import { NotDuringLogIn } from "@/components/ball-waits";
import { ListPageShapes } from "@/components/skeleton";

export default function Loading() {
  return (
    <NotDuringLogIn>
      <ListPageShapes />
    </NotDuringLogIn>
  );
}
