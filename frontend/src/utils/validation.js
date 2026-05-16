export function validateECGFiles(files) {
  if (!files || files.length === 0) {
    return { valid: false, message: 'No files selected.' }
  }

  const datFile = Array.from(files).find(f => /\.dat$/i.test(f.name))
  const heaFile = Array.from(files).find(f => /\.hea$/i.test(f.name))

  if (!datFile || !heaFile) {
    return { valid: false, message: 'Select one .dat and one .hea file with matching names.' }
  }

  const datBase = datFile.name.replace(/\.dat$/i, '')
  const heaBase = heaFile.name.replace(/\.hea$/i, '')

  if (datBase.toLowerCase() !== heaBase.toLowerCase()) {
    return { valid: false, message: `Base names don't match: "${datBase}.dat" vs "${heaBase}.hea"` }
  }

  if (datFile.size === 0 || heaFile.size === 0) {
    return { valid: false, message: 'One of the files is empty.' }
  }

  return { valid: true, message: '', datFile, heaFile }
}
