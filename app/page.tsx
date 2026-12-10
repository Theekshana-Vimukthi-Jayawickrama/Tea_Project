import { SabraSite } from "@/components/sabra-site";

export default function Home() {
  return <SabraSite motionFootage={process.env.SABRA_HARVEST_FOOTAGE === "true"} />;
}
