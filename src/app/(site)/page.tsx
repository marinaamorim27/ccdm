import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";
import { getHomeContent } from "@/lib/data/public";

export default async function HomePage() {
  return <HomeCartaz content={await getHomeContent()} />;
}
