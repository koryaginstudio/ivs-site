import { HomeBlocks } from "@/components/HomeBlocks";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getSitePage } from "@/lib/site-copy";

export const revalidate = 300;

export default async function HomePage() {
  const page = await getSitePage("home");
  return (
    <>
      <Header />
      <HomeBlocks blocks={page?.blocks ?? []} />
      <Footer />
    </>
  );
}
