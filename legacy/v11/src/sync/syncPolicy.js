// A small private group does not need continuous background requests.
export const syncInterval = (page, failures = 0) => Math.min(300000, (page === "split" ? 15000 : 60000) * 2 ** Math.min(5, Math.max(0, failures)));
export const maySync = ({ hidden, online, groups }) => !hidden && online !== false && groups > 0;
