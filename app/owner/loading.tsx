import { NotDuringLogIn } from "@/components/ball-waits";
import { DashboardShapes } from "@/components/skeleton";

export default function Loading() {
  return (
    <NotDuringLogIn>
      <DashboardShapes />
    </NotDuringLogIn>
  );
}
