/**
 * Unpacked data one conversion may hold, in memory or written to the work
 * directory. Uploads are capped at 100 MB and a legitimate archive expands a few
 * times at most, so this is a bomb guard rather than a capacity target.
 */
export const MAX_UNPACKED = 512 * 1024 * 1024;

/** The refusal every archive reader throws when it would pass that cap. */
export const tooLarge = () =>
  new Error(
    `That archive unpacks to more than ${Math.round(MAX_UNPACKED / (1024 * 1024))} MB, which this service will not rebuild.`,
  );
