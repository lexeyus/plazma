import type { Profile } from "~/types/order";

export function useProfile() {
  const api = useDemoApiContext();
  const { data: profile, error, pending } = useAsyncData<Profile | null>(
    "profile",
    () => $fetch<Profile>("/api/profile", { baseURL: api.baseURL, headers: api.headers }),
    { default: () => null },
  );

  return { profile, error, pending };
}
