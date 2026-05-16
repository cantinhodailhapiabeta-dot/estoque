import multer from "multer"
import path from "path"
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "./uploads"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
})
export const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } })
export const uploadInvoice = multer({
  storage: multer.diskStorage({
    destination: "./uploads/invoices",
    filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
})
