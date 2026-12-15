// IndexNow publishes this verification value as plain text at the site root.
export const publicIndexNowKey =
  "e72ec1cf2eea3e2ebcbf357f42a5040e9faadac40f0c00f4"

export function indexNowKey(override) {
  const key = override?.trim() || publicIndexNowKey
  if (!/^[0-9a-zA-Z-]{8,128}$/.test(key))
    throw new Error("Invalid IndexNow verification key.")
  return key
}
