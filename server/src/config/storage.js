/**
 * Storage abstraction: uses local disk in dev (USE_LOCAL_STORAGE=true) or AWS S3 in prod.
 */
const path = require('path');
const fs = require('fs');
const { S3Client, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { Upload } = require('@aws-sdk/lib-storage');

const USE_LOCAL = process.env.USE_LOCAL_STORAGE === 'true';
const LOCAL_UPLOAD_DIR = path.join(__dirname, '../../uploads');

if (USE_LOCAL && !fs.existsSync(LOCAL_UPLOAD_DIR)) {
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
}

const s3Client = USE_LOCAL
  ? null
  : new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

/**
 * Upload a file buffer to S3 or local disk.
 * Returns { key, url }
 */
const uploadFile = async ({ buffer, originalName, mimetype, folder = 'resumes' }) => {
  const { v4: uuidv4 } = require('uuid');
  const ext = path.extname(originalName);
  const key = `${folder}/${uuidv4()}${ext}`;

  if (USE_LOCAL) {
    const dest = path.join(LOCAL_UPLOAD_DIR, path.basename(key));
    fs.writeFileSync(dest, buffer);
    return { key, url: `/uploads/${path.basename(key)}` };
  }

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
    },
  });
  await upload.done();
  return { key, url: null }; // URL generated via pre-signed on demand
};

/**
 * Generate a pre-signed GET URL (S3) or a local path URL.
 * Expires in 1 hour by default.
 */
const getFileUrl = async (key, expiresIn = 3600) => {
  if (USE_LOCAL) {
    return `/uploads/${path.basename(key)}`;
  }
  const command = new GetObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Delete a file from S3 or local disk.
 */
const deleteFile = async (key) => {
  if (USE_LOCAL) {
    const filePath = path.join(LOCAL_UPLOAD_DIR, path.basename(key));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return;
  }
  await s3Client.send(
    new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key })
  );
};

module.exports = { uploadFile, getFileUrl, deleteFile, USE_LOCAL };
