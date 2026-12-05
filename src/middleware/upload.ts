import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { config } from '../config/index.js'

const uploadRoot = path.resolve(config.uploadDir)

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadRoot)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg'
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`
    cb(null, name)
  },
})

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  if (!file.mimetype.startsWith('image/')) {
    cb(new Error('Only image uploads are allowed'))
    return
  }
  cb(null, true)
}

export const imageUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
})
