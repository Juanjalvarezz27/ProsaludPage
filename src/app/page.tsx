import { HomeExperience } from "@/components/home/HomeExperience";
import { getHeroCatalogStats } from "@/lib/neon-stats";

export default async function HomePage() {
  const heroStats = await getHeroCatalogStats();
  return <HomeExperience heroStats={heroStats} />;
}
