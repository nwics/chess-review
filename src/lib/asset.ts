/** Address of a file in public/. Next.js does not add the base path to these itself. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
