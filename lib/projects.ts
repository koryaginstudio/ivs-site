import { readStore } from "./admin/store";
import { isLegacyLink } from "./legacy-links";

export type ProjectPost = {
  slug: string;
  title: string;
  industry: string | null;
  industryId: number | null;
  competencyIds: number[];
  year: number;
  description: string | null;
  solution?: string | null;
  result?: string | null;
  featured?: boolean;
  image: string | null;
  photos?: string[];
  sourceUrl: string;
};

export async function getProjects(): Promise<ProjectPost[]> {
  return (await readStore<ProjectPost[]>("projects", [])).map(item=>({...item,sourceUrl:isLegacyLink(item.sourceUrl)?"":item.sourceUrl}));
}
