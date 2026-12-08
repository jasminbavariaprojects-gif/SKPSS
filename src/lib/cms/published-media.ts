type MediaRecord = { image: string; published: boolean };

// Only records confirmed as published may request a public download link.
export async function resolvePublishedMedia<T extends MediaRecord>(
  records: T[],
  sign: (path: string) => Promise<string>,
): Promise<T[]> {
  return Promise.all(
    records
      .filter((record) => record.published)
      .map(async (record) => {
        if (!record.image.startsWith("media:")) return record;
        const image = await sign(record.image.slice(6));
        return { ...record, image };
      }),
  );
}
