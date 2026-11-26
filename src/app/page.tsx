import { MissionHeader } from "@/components/mission-header";
import { FlightDeck } from "@/components/flight-deck";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <MissionHeader />
      <main className="flex flex-1 flex-col">
        <FlightDeck />
      </main>
    </div>
  );
}
