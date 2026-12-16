/** Remove the callback parameters before rendering. The first consumer gets the code. */
export function captureAuthCode(href: string, replace: (path: string) => void) {
  const url = new URL(href)
  let code = url.searchParams.get("code")
  if (url.search || url.hash) replace(url.pathname)
  return () => {
    const value = code
    code = null
    return value
  }
}
