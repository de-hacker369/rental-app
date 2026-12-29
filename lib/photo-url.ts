/** The address of a house photo. House photos are public; receipt photos never go through here. */
export const photoUrl = (path: string) =>
  path.startsWith("/photos/") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/house-photos/${path}`;
