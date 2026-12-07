export const isPhotoAccessClosed = (availableFrom, now = Date.now()) => {
  const availableAt = Date.parse(availableFrom || "");
  return Number.isFinite(availableAt) && now < availableAt;
};
