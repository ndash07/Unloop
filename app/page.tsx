import Workspace from "@/components/unloop/workspace";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Workspace today={new Date().toISOString().slice(0, 10)} />;
}
