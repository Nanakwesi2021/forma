/** Only same-site paths may be used as a sign-in destination. */
export const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(v) ? v : "/account");
