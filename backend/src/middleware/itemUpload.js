import multer from "multer";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1, fields: 10 },
  fileFilter(_request, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      return callback({ status: 400, code: "INVALID_IMAGE_TYPE", message: "Upload a JPG, PNG, or WEBP image." });
    }
    return callback(null, true);
  },
});

export const parseItemImage = upload.single("image");

export function verifyItemImage(request, _response, next) {
  if (!request.file) return next();

  const { buffer, mimetype } = request.file;
  const isJpeg = mimetype === "image/jpeg" && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = mimetype === "image/png" && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = mimetype === "image/webp"
    && buffer.toString("ascii", 0, 4) === "RIFF"
    && buffer.toString("ascii", 8, 12) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    return next({ status: 400, code: "INVALID_IMAGE_CONTENT", message: "The uploaded file is not a valid JPG, PNG, or WEBP image." });
  }
  return next();
}

export function uploadErrorHandler(error, _request, _response, next) {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Image uploads must be 5 MB or smaller."
      : "Only one image file may be uploaded.";
    return next({ status: 400, code: "INVALID_UPLOAD", message });
  }
  return next(error);
}
