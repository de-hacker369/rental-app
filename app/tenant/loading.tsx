import { NotDuringLogIn } from "@/components/ball-waits";
import { PhotoPageShapes } from "@/components/skeleton";

export default function Loading() {
  return (
    <NotDuringLogIn>
      <PhotoPageShapes />
    </NotDuringLogIn>
  );
}
