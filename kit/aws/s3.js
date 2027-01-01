import { AWS_REGION, AWS_PROFILE, AWS_S3_DEFAULT_BUCKET_NAME } from 'astro:env/server';

import { basename, dirname, extname } from 'node:path/posix';

import { S3Client, ListObjectsV2Command, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';

const CREDENTIAL_ERROR_NAMES = new Set(['TokenProviderError', 'CredentialsProviderError', 'ExpiredTokenException', 'ExpiredToken']);

export const s3Client = new S3Client({
  region: AWS_REGION,
  ...(AWS_PROFILE ? { profile: AWS_PROFILE } : {}),
});

async function resolveUrls(Bucket, Key, { includePreviewUrl, includeDownloadUrl, includeDeleteUrl } = {}) {
  const [previewUrl, downloadUrl, deleteUrl] = await Promise.all([
    includePreviewUrl ? getSignedPreviewUrl(Bucket, Key) : undefined,
    includeDownloadUrl ? getSignedDownloadUrl(Bucket, Key) : undefined,
    includeDeleteUrl ? getSignedDeleteUrl(Bucket, Key) : undefined,
  ]);
  return { previewUrl, downloadUrl, deleteUrl };
}

export async function getObject(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { includePreviewUrl, includeDownloadUrl, includeDeleteUrl } = {}) {
  const request = formatRequest({ Bucket, Key });
  try {
    const [response, urls] = await Promise.all([
      s3Client.send(new HeadObjectCommand(request)),
      resolveUrls(Bucket, Key, { includePreviewUrl, includeDownloadUrl, includeDeleteUrl }),
    ]);
    return {
      request,
      success: true,
      item: {
        key: Key,
        ext: extname(Key),
        path: dirname(Key),
        name: basename(Key),
        size: response.ContentLength,
        type: response.ContentType,
        uuid: response.Metadata?.uuid,
        originalName: response.Metadata?.['original-filename'],
        lastModified: response.LastModified,
        ...urls,
      },
    };
  }
  catch (error) {
    if (CREDENTIAL_ERROR_NAMES.has(error?.name)) throw error;
    return { request, error };
  }
}

export async function listObjects(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, { prefix, limit, startkey, token, includePreviewUrl, includeDownloadUrl, includeDeleteUrl } = {}) {
  const request = formatRequest({
    Bucket,
    Prefix: prefix,
    MaxKeys: limit,
    ContinuationToken: token,
    StartAfter: startkey,
  });

  try {
    const response = await s3Client.send(new ListObjectsV2Command(request));
    const items = await Promise.all(
      (response.Contents || [])
        .filter(item => item.Key && !item.Key.endsWith('/'))
        .map(async (item) => {
          const urls = await resolveUrls(Bucket, item.Key, { includePreviewUrl, includeDownloadUrl, includeDeleteUrl });
          return {
            key: item.Key,
            ext: extname(item.Key),
            path: dirname(item.Key),
            name: basename(item.Key),
            size: item.Size,
            class: item.StorageClass,
            ...urls,
          };
        }),
    );
    return {
      request,
      success: true,
      truncated: response.IsTruncated,
      token: response.NextContinuationToken,
      count: response.KeyCount,
      items,
    };
  }
  catch (error) {
    if (CREDENTIAL_ERROR_NAMES.has(error?.name)) throw error;
    return { request, error };
  }
}

export function getSignedPreviewUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  return getSignedUrl(s3Client, new GetObjectCommand({ Bucket, Key }), { expiresIn });
}

export function getSignedDownloadUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  const name = basename(Key);
  // Sanitize ASCII fallback and include RFC 5987 UTF-8 filename to prevent header injection and support non-ASCII names.
  const asciiName = name.replace(/["\\\r\n]/g, '_').replace(/[^\x20-\x7E]/g, '_');
  const ResponseContentDisposition = `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(name)}`;
  return getSignedUrl(s3Client, new GetObjectCommand({ Bucket, Key, ResponseContentDisposition }), { expiresIn });
}

export function getSignedDeleteUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  return getSignedUrl(s3Client, new DeleteObjectCommand({ Bucket, Key }), { expiresIn });
}

export function createPresignedUploadPost(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, { prefix, filename, metauuid, filetypes, maxSizeBytes, expires = 3600 } = {}) {
  // NOTE: The '${filename}' token is a reserved keyword where S3 maintains the original filename.
  const cleanPrefix = prefix?.replace(/^\/+|\/+$/g, '');
  const Key = [cleanPrefix, (filename || '${filename}')].filter(Boolean).join('/');

  const Fields = {
    'bucket': Bucket,
    'x-amz-meta-uuid': metauuid,
  };

  const [keycond, keyval] = filename
    ? ['eq', Key]
    : ['starts-with', cleanPrefix ? `${cleanPrefix}/` : ''];

  // Restrict Content-Type in the S3 policy when filetypes share a single MIME type or category.
  const mimePrefixes = new Set((filetypes || []).map(type => type.split('/')[0]).filter(Boolean));
  const contentTypeCondition = filetypes?.length === 1
    ? ['eq', '$Content-Type', filetypes[0]]
    : mimePrefixes.size === 1
      ? ['starts-with', '$Content-Type', `${[...mimePrefixes][0]}/`]
      : ['starts-with', '$Content-Type', ''];

  const Conditions = [
    ['eq', '$bucket', Bucket],
    [keycond, '$key', keyval],
    ['eq', '$x-amz-meta-uuid', metauuid],
    ['starts-with', '$x-amz-meta-original-filename', ''],
    contentTypeCondition,
    ['content-length-range', 0, maxSizeBytes],
  ];

  return createPresignedPost(s3Client, {
    Bucket, Key, Fields, Conditions, Expires: expires,
  });
}

function formatRequest(input) {
  // Remove all `undefined` values from the request object.
  return Object.entries(input).reduce((memo, [key, val]) => {
    if (typeof val !== 'undefined') memo[key] = val;
    return memo;
  }, {});
}
