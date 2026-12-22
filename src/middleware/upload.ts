import multer from "multer";
import path from "node:path";

const storage = multer.diskStorage({
  destination: path.resolve("assets"),
  filename: (_req, file, cb) => {
    const ext =
      path.extname(file.originalname) ||
      (file.mimetype === "image/png" ? ".png" : ".jpg");
    cb(null, `${Date.now()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG and PNG are allowed"));
    }
  },
});