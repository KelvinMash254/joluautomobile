import { useEffect } from "react";

export default function PageMeta({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = `${title} | Jolu Automobile`;
    const descriptionMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const openGraphTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    const openGraphDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (descriptionMeta) descriptionMeta.content = description;
    if (openGraphTitle) openGraphTitle.content = `${title} | Jolu Automobile`;
    if (openGraphDescription) openGraphDescription.content = description;
  }, [title, description]);

  return null;
}
