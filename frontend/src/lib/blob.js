import { put } from '@vercel/blob'

export async function uploadECGFiles(datFile, heaFile) {
  const token = import.meta.env.VITE_BLOB_READ_WRITE_TOKEN

  if (!token) {
    throw new Error('VITE_BLOB_READ_WRITE_TOKEN is not set. Check your .env file.')
  }

  const options = { access: 'public', token }

  const [datBlob, heaBlob] = await Promise.all([
    put(datFile.name, datFile, options),
    put(heaFile.name, heaFile, options),
  ])

  return {
    dat_url: datBlob.url,
    hea_url: heaBlob.url,
    base_name: datFile.name.replace(/\.dat$/i, ''),
  }
}
