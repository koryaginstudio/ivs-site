import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/guard";
import { getSitePage } from "@/lib/site-copy";
import { HomeBlocks } from "@/components/HomeBlocks";

export const dynamic = "force-dynamic";

export default async function HomeBlockPreviewPage({ params }: { params: Promise<{ block: string }> }) {
  await requireAdmin();
  const { block: blockId } = await params;
  const page = await getSitePage("home");
  const block = page?.blocks.find((item) => item.id === blockId);
  if (!block) notFound();
  return (
    <main className="homeBlockPreview" style={{ background: "#fff" }}>
      <HomeBlocks blocks={[block]} preview />
    </main>
  );
}
