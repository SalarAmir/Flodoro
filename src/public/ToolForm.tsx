import { useSyncExternalStore, type ComponentProps } from "react"
import { Input } from "@/components/ui/input"

const subscribe = () => () => {}
const browserReady = () => true
const serverReady = () => false

export function useToolReady() {
  return useSyncExternalStore(subscribe, browserReady, serverReady)
}

export function NumberField({
  label,
  ...props
}: ComponentProps<typeof Input> & { label: string }) {
  return (
    <label className="tool-field">
      <span>{label}</span>
      <Input
        className="fd-input"
        type="number"
        step="1"
        inputMode="numeric"
        required
        {...props}
      />
    </label>
  )
}
