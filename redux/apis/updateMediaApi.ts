import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { MediaItem } from "@/redux/features/mediaUpload/types";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

type MediaMetadataPatch = Partial<
  Pick<MediaItem, "description" | "tags" | "words" | "visibility">
> & (
  | { width: number; height: number }
  | { width?: never; height?: never }
);

export const updateMediaApi = createApi({
  reducerPath: "updateMediaApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const { token } = (getState() as { auth: { token: string | null } }).auth;
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  endpoints: (builder) => ({
    updateMedia: builder.mutation<
      MediaItem,
      { mediaId: string; patch: MediaMetadataPatch }
    >({
      query: ({ mediaId, patch }) => ({
        url: `/api/media/${mediaId}`,
        method: "PATCH",
        body: patch,
      }),
    }),
  }),
});

export const { useUpdateMediaMutation } = updateMediaApi;
