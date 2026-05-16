import { v4 as uuidv4 } from 'uuid'

export function generateLogId() {
  const short = uuidv4().replace(/-/g, '').slice(0, 8)
  return `ecg_${short}`
}
